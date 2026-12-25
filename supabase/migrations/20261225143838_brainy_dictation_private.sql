-- Keep privileged rate limiting outside API schemas. Only a caller-rights wrapper is public.
create schema brainy_voice_private;
revoke all on schema brainy_voice_private from public, anon, authenticated;
grant usage on schema brainy_voice_private to authenticated;
alter function public.brainy_dictation_claim(uuid,text) set schema brainy_voice_private;
revoke all on function brainy_voice_private.brainy_dictation_claim(uuid,text) from public, anon;
grant execute on function brainy_voice_private.brainy_dictation_claim(uuid,text) to authenticated;
create function public.brainy_dictation_claim(p_request_id uuid, p_action text)
returns text language sql security invoker set search_path = ''
as $$ select brainy_voice_private.brainy_dictation_claim(p_request_id,p_action) $$;
revoke all on function public.brainy_dictation_claim(uuid,text) from public, anon;
grant execute on function public.brainy_dictation_claim(uuid,text) to authenticated;
-- Explicitly deny direct access even if a table grant is accidentally added later.
create policy no_client_access on public.brainy_dictation_requests as restrictive
for all to anon, authenticated using (false) with check (false);
