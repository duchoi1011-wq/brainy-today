-- 되돌리기: 20270101071600_search_vault_speed 이전 정의 (자동 적용 안 됨 · 필요할 때만 직접 실행)
CREATE OR REPLACE FUNCTION public.search_vault(q text, k integer DEFAULT 10, p_folder text DEFAULT NULL::text)
 RETURNS TABLE(path text, title text, top_folder text, score numeric, snippet text, mtime timestamp with time zone, tags text[])
 LANGUAGE plpgsql
 STABLE
 SET search_path TO 'public', 'extensions'
AS $function$
#variable_conflict use_column
declare
  terms text[];
begin
  terms := (select coalesce(array_agg(t), '{}')
            from (select distinct trim(x) as t
                  from unnest(regexp_split_to_array(coalesce(q, ''), '\s+')) x
                  where length(trim(x)) >= 1 limit 8) s);
  if array_length(terms, 1) is null then
    return;
  end if;
  return query
  with hit as (
    select n.path, n.title, n.body, n.mtime, n.tags
    from public.notes n
    where (p_folder is null or n.path like p_folder || '%')
      and exists (select 1 from unnest(terms) t
                  where n.title ilike '%' || t || '%'
                     or strpos(n.body, t) > 0 or strpos(n.body, lower(t)) > 0
                     or exists (select 1 from unnest(n.tags) g where g ilike '%' || t || '%'))
  ),
  scored as (
    select h.*, split_part(h.path, '/', 1) as top_folder,
      (select count(*) from unnest(terms) t where h.title ilike '%' || t || '%') as title_hits,
      (select count(*) from unnest(terms) t where strpos(h.body, t) > 0 or strpos(h.body, lower(t)) > 0) as body_hits,
      (select count(*) from unnest(terms) t where exists (select 1 from unnest(h.tags) g where g ilike '%' || t || '%')) as tag_hits,
      case when h.title ilike '%' || q || '%' then 2 else 0 end as whole_title,
      similarity(h.title, q) as tsim,
      word_similarity(q, left(h.body, 4000)) as bsim
    from hit h
  ),
  ranked as (
    select s.*,
      (s.title_hits * 2 + s.body_hits + s.tag_hits + s.whole_title + s.tsim * 3 + s.bsim * 2) as raw,
      public.note_weight(s.path, s.mtime) as w
    from scored s
  )
  select r.path, r.title, r.top_folder,
    round((r.raw * r.w)::numeric, 2) as score,
    regexp_replace(
      coalesce(
        (select substr(r.body, greatest(1, strpos(r.body, t) - 80), 240)
           from unnest(terms) t where strpos(r.body, t) > 0 limit 1),
        left(r.body, 200)),
      '\s+', ' ', 'g') as snippet,
    r.mtime, r.tags
  from ranked r
  order by 4 desc, r.mtime desc
  limit greatest(1, least(k, 50));
end;
$function$;
drop index if exists public.notes_synced_idx;
