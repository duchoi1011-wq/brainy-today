-- 노트 검색 속도 (2027-01-01) — 결과(글 · 차례 · 점수)는 전과 같고 계산만 줄인다.
-- 전: 낱말이 든 노트 전부에 word_similarity(무거운 비교)를 점수와 정렬에서 두 번씩 계산 → 평균 4.2초.
-- 후: 가벼운 점수를 먼저 내고, 무거운 점수를 최대(2점)로 받아도 상위 k 에 못 드는 노트는 건너뛴다. 나머지만 한 번 계산.
-- 바뀐 노트 확인(synced_at > …)은 표 전체를 훑던 것을 색인으로.
create index if not exists notes_synced_idx on public.notes using btree (synced_at);

create or replace function public.search_vault(q text, k integer default 10, p_folder text default null::text)
 returns table(path text, title text, top_folder text, score numeric, snippet text, mtime timestamp with time zone, tags text[])
 language plpgsql
 stable
 set search_path to 'public', 'extensions'
as $function$
#variable_conflict use_column
declare
  terms text[];
  lim int := greatest(1, least(k, 50));
begin
  terms := (select coalesce(array_agg(t), '{}')
            from (select distinct trim(x) as t
                  from unnest(regexp_split_to_array(coalesce(q, ''), '\s+')) x
                  where length(trim(x)) >= 1 limit 8) s);
  if array_length(terms, 1) is null then
    return;
  end if;
  return query
  with hit as materialized (
    select n.path, n.title, n.body, n.mtime, n.tags,
      (select count(*) from unnest(terms) t where n.title ilike '%' || t || '%') as title_hits,
      (select count(*) from unnest(terms) t where strpos(n.body, t) > 0 or strpos(n.body, lower(t)) > 0) as body_hits,
      (select count(*) from unnest(terms) t where exists (select 1 from unnest(n.tags) g where g ilike '%' || t || '%')) as tag_hits
    from public.notes n
    where (p_folder is null or n.path like p_folder || '%')
  ),
  base as materialized (
    select h.*,
      (h.title_hits * 2 + h.body_hits + h.tag_hits
        + case when h.title ilike '%' || q || '%' then 2 else 0 end
        + similarity(h.title, q) * 3) as raw0,
      public.note_weight(h.path, h.mtime) as w
    from hit h
    where h.title_hits + h.body_hits + h.tag_hits > 0
  ),
  cut as materialized (
    select coalesce((select b.raw0 * b.w from base b order by 1 desc offset lim - 1 limit 1), '-infinity'::float8) as c
  ),
  ranked as materialized (
    select b.*, round(((b.raw0 + word_similarity(q, left(b.body, 4000)) * 2) * b.w)::numeric, 2) as s
    from base b, cut
    where (b.raw0 + 2) * b.w + 0.02 >= cut.c   -- 0.02 = 반올림 여유
  ),
  top as materialized (
    select * from ranked r order by r.s desc, r.mtime desc limit lim
  )
  select r.path, r.title, split_part(r.path, '/', 1), r.s,
    regexp_replace(
      coalesce(
        (select substr(r.body, greatest(1, strpos(r.body, t) - 80), 240)
           from unnest(terms) t where strpos(r.body, t) > 0 limit 1),
        left(r.body, 200)),
      '\s+', ' ', 'g'),
    r.mtime, r.tags
  from top r
  order by r.s desc, r.mtime desc;
end;
$function$;
