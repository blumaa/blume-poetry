-- An open has no url; a mail app may send no user agent. Defaults make both
-- optional in the generated types, which otherwise forbid null. Same
-- signature, so the grants of 20261129000000 stay.
create or replace function record_email_event(
  p_send_id uuid, p_type email_event_type, p_url text default null, p_user_agent text default null
)
returns void
language sql
set search_path = ''
as $$
  insert into public.email_events (send_id, type, url, user_agent)
  select s.id, p_type, p_url, left(p_user_agent, 512)
    from public.email_sends s
   where s.id = p_send_id;
$$;
