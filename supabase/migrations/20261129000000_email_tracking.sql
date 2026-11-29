-- Per-recipient opens and clicks. Gmail SMTP sends no events, so the site
-- counts them: a pixel per mail (/api/email/open) and a signed redirect per
-- link (/api/email/click). Opens are a lower bound plus noise: Apple Mail
-- preloads images, and some clients block them.

create type email_kind as enum ('poem', 'newsletter', 'comment_reply');
create type email_event_type as enum ('open', 'click');

-- Null on mail sent before tracking began.
alter table email_logs add column kind email_kind;

-- One row per recipient of a send. Its id is in the pixel and link URLs.
create table email_sends (
  id uuid primary key default gen_random_uuid(),
  email_log_id uuid not null references email_logs (id) on delete cascade,
  recipient text not null,
  sent_at timestamptz not null default now()
);
create index email_sends_email_log_id_idx on email_sends (email_log_id);

create table email_events (
  id bigint generated always as identity primary key,
  send_id uuid not null references email_sends (id) on delete cascade,
  type email_event_type not null,
  url text,
  user_agent text,
  created_at timestamptz not null default now(),
  constraint email_events_url_on_click check ((type = 'click') = (url is not null))
);
create index email_events_send_id_idx on email_events (send_id);

alter table email_sends enable row level security;
alter table email_events enable row level security;
create policy "Admin can read email sends" on email_sends
  for select to authenticated using ((select is_admin()));
create policy "Admin can read email events" on email_events
  for select to authenticated using ((select is_admin()));

-- Records an event for a send that exists; an unknown id records nothing.
-- Service role only: the public key cannot write events.
create function record_email_event(
  p_send_id uuid, p_type email_event_type, p_url text, p_user_agent text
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
revoke execute on function record_email_event(uuid, email_event_type, text, text) from public, anon, authenticated;
grant execute on function record_email_event(uuid, email_event_type, text, text) to service_role;

-- Per recipient: opens, first and last open, clicks. RLS of the tables applies.
create view email_send_stats with (security_invoker = true) as
select s.id,
       s.email_log_id,
       s.recipient,
       s.sent_at,
       count(e.id) filter (where e.type = 'open')::int as opens,
       min(e.created_at) filter (where e.type = 'open') as first_opened_at,
       max(e.created_at) filter (where e.type = 'open') as last_opened_at,
       count(e.id) filter (where e.type = 'click')::int as clicks
  from public.email_sends s
  left join public.email_events e on e.send_id = s.id
 group by s.id;

-- Per tracked send-out: how many recipients opened and clicked.
create view email_log_stats with (security_invoker = true) as
select l.id,
       l.subject,
       l.kind,
       l.sent_at,
       l.status,
       count(st.id)::int as recipients,
       count(st.id) filter (where st.opens > 0)::int as opened,
       coalesce(sum(st.opens), 0)::int as opens,
       count(st.id) filter (where st.clicks > 0)::int as clicked,
       coalesce(sum(st.clicks), 0)::int as clicks
  from public.email_logs l
  left join public.email_send_stats st on st.email_log_id = l.id
 where l.kind is not null
 group by l.id;
