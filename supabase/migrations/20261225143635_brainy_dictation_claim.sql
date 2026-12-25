-- brainy-dictation: 요청 중복·과용 막기 (Edge Function brainy-dictation 이 부른 사람의 로그인으로 rpc 호출)
-- 남기는 것: request_id · user_id · action · 시각 뿐. 녹음·글·키는 저장하지 않는다. 2일 지난 줄은 부를 때마다 지운다.
-- 한도(사람·동작마다, 최근 구간 기준): transcribe 분 4 · 시 30 · 일 120 / correct 분 8 · 시 60 · 일 200
-- 되돌리기: drop function public.brainy_dictation_claim(uuid, text); drop table public.brainy_dictation_requests;

create table if not exists public.brainy_dictation_requests (
  request_id uuid primary key,
  user_id    uuid not null,
  action     text not null check (action in ('transcribe', 'correct')),
  created_at timestamptz not null default now()
);

create index if not exists brainy_dictation_requests_user_action_time
  on public.brainy_dictation_requests (user_id, action, created_at desc);

-- 표는 아무도 직접 못 본다: RLS 켜고 정책 없음 + 권한 회수. 아래 함수만 쓴다.
alter table public.brainy_dictation_requests enable row level security;
revoke all on table public.brainy_dictation_requests from public, anon, authenticated;

create or replace function public.brainy_dictation_claim(p_request_id uuid, p_action text)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
  n_min  int;
  n_hour int;
  n_day  int;
  lim_min  int;
  lim_hour int;
  lim_day  int;
begin
  if uid is null then return 'login_required'; end if;
  if not exists (select 1 from public.owners o where o.user_id = uid) then return 'not_owner'; end if;
  if p_request_id is null then return 'bad_request'; end if;

  case p_action
    when 'transcribe' then lim_min := 4; lim_hour := 30; lim_day := 120;
    when 'correct'    then lim_min := 8; lim_hour := 60; lim_day := 200;
    else return 'bad_request';
  end case;

  -- 같은 사람의 동시 요청은 한 줄로 세워 센다 (세고 넣는 사이 끼어들기 방지)
  perform pg_advisory_xact_lock(hashtextextended('brainy_dictation:' || uid::text, 0));

  delete from public.brainy_dictation_requests
   where user_id = uid and created_at < now() - interval '2 days';

  if exists (select 1 from public.brainy_dictation_requests r where r.request_id = p_request_id) then
    return 'duplicate';
  end if;

  select count(*) filter (where r.created_at > now() - interval '1 minute'),
         count(*) filter (where r.created_at > now() - interval '1 hour'),
         count(*)
    into n_min, n_hour, n_day
    from public.brainy_dictation_requests r
   where r.user_id = uid and r.action = p_action and r.created_at > now() - interval '1 day';

  if n_min >= lim_min or n_hour >= lim_hour or n_day >= lim_day then
    return 'rate_limited';
  end if;

  insert into public.brainy_dictation_requests (request_id, user_id, action)
  values (p_request_id, uid, p_action)
  on conflict (request_id) do nothing;
  if not found then return 'duplicate'; end if;   -- 다른 사람의 같은 request_id 와 부딪힌 경우

  return 'ok';
end;
$$;

revoke all on function public.brainy_dictation_claim(uuid, text) from public, anon;
grant execute on function public.brainy_dictation_claim(uuid, text) to authenticated;
