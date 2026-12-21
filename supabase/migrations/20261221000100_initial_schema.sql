-- Pull platform schema. Apply with: supabase db push
create extension if not exists pgcrypto;

create type public.pull_status as enum ('pending','accepted','declined','cancelled');
create type public.intent_status as enum ('active','paused','completed');
create type public.meeting_status as enum ('proposed','accepted','declined','cancelled','completed');

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text unique not null check (username ~ '^[a-z0-9_]{3,24}$'),
  full_name text not null check (char_length(full_name) between 2 and 80),
  avatar_url text,
  bio text not null default '' check (char_length(bio) <= 500),
  location text not null default '',
  organization text not null default '',
  role text not null default '',
  skills text[] not null default '{}',
  interests text[] not null default '{}',
  industries text[] not null default '{}',
  can_offer text[] not null default '{}',
  looking_for text[] not null default '{}',
  connection_types text[] not null default '{}',
  availability text not null default 'Flexible',
  meeting_preference text not null default 'Either' check (meeting_preference in ('Remote','In person','Either')),
  portfolio_url text,
  social_links jsonb not null default '{}'::jsonb,
  is_onboarded boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index profiles_search_idx on public.profiles using gin (to_tsvector('english', coalesce(full_name,'') || ' ' || coalesce(username,'') || ' ' || coalesce(role,'') || ' ' || coalesce(bio,'')));
create index profiles_skills_idx on public.profiles using gin(skills);

create table public.intents (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null references public.profiles(id) on delete cascade,
 title text not null check(char_length(title) between 3 and 100),
 description text not null default '' check(char_length(description) <= 1200),
 person_needed text not null default '',
 skills text[] not null default '{}',
 category text not null default 'Other',
 location_preference text not null default '',
 meeting_preference text not null default 'Either' check(meeting_preference in ('Remote','In person','Either')),
 duration text not null default 'Flexible',
 tags text[] not null default '{}',
 status public.intent_status not null default 'active',
 is_active boolean not null default false,
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);
create index intents_user_idx on public.intents(user_id);
create unique index intents_one_active_per_user on public.intents(user_id) where is_active and status='active';

create table public.pull_requests (
 id uuid primary key default gen_random_uuid(),
 sender_id uuid not null references public.profiles(id) on delete cascade,
 receiver_id uuid not null references public.profiles(id) on delete cascade,
 intent_id uuid references public.intents(id) on delete set null,
 message text not null default '' check(char_length(message) <= 500),
 status public.pull_status not null default 'pending',
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now(),
 check(sender_id <> receiver_id),
 unique(sender_id, receiver_id)
);
create index pull_receiver_status_idx on public.pull_requests(receiver_id,status,created_at desc);

create table public.connections (
 id uuid primary key default gen_random_uuid(),
 user_a uuid not null references public.profiles(id) on delete cascade,
 user_b uuid not null references public.profiles(id) on delete cascade,
 created_at timestamptz not null default now(),
 check(user_a < user_b),
 unique(user_a,user_b)
);
create index connections_user_a_idx on public.connections(user_a);
create index connections_user_b_idx on public.connections(user_b);

create table public.conversations (
 id uuid primary key default gen_random_uuid(),
 user_a uuid not null references public.profiles(id) on delete cascade,
 user_b uuid not null references public.profiles(id) on delete cascade,
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now(),
 check(user_a < user_b),
 unique(user_a,user_b)
);
create table public.messages (
 id uuid primary key default gen_random_uuid(),
 conversation_id uuid not null references public.conversations(id) on delete cascade,
 sender_id uuid not null references public.profiles(id) on delete cascade,
 body text not null check(char_length(body) between 1 and 5000),
 read_at timestamptz,
 created_at timestamptz not null default now()
);
create index messages_conversation_idx on public.messages(conversation_id,created_at);

create table public.meetings (
 id uuid primary key default gen_random_uuid(),
 proposer_id uuid not null references public.profiles(id) on delete cascade,
 recipient_id uuid not null references public.profiles(id) on delete cascade,
 conversation_id uuid references public.conversations(id) on delete cascade,
 scheduled_at timestamptz not null,
 duration_minutes int not null check(duration_minutes in (15,30,45)),
 message text not null default '' check(char_length(message) <= 500),
 meeting_url text,
 status public.meeting_status not null default 'proposed',
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now(),
 check(proposer_id <> recipient_id)
);
create index meetings_people_idx on public.meetings(proposer_id,recipient_id,scheduled_at);

create table public.notifications (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null references public.profiles(id) on delete cascade,
 actor_id uuid references public.profiles(id) on delete set null,
 type text not null check(type in ('pull_received','pull_accepted','new_message','meeting_proposed','meeting_accepted','meeting_declined','connection_removed','system')),
 title text not null,
 body text not null default '',
 entity_id uuid,
 read_at timestamptz,
 created_at timestamptz not null default now()
);
create index notifications_user_idx on public.notifications(user_id,created_at desc);

create table public.blocks (
 blocker_id uuid not null references public.profiles(id) on delete cascade,
 blocked_id uuid not null references public.profiles(id) on delete cascade,
 created_at timestamptz not null default now(),
 primary key(blocker_id,blocked_id),
 check(blocker_id <> blocked_id)
);
create table public.reports (
 id uuid primary key default gen_random_uuid(),
 reporter_id uuid not null references public.profiles(id) on delete cascade,
 reported_id uuid not null references public.profiles(id) on delete cascade,
 reason text not null check(char_length(reason) between 3 and 80),
 details text not null default '' check(char_length(details) <= 2000),
 status text not null default 'open' check(status in ('open','reviewing','resolved','dismissed')),
 created_at timestamptz not null default now(),
 check(reporter_id <> reported_id)
);
create index reports_status_idx on public.reports(status,created_at);

create table public.analytics_events (
 id bigint generated always as identity primary key,
 user_id uuid references public.profiles(id) on delete set null,
 event_name text not null,
 properties jsonb not null default '{}'::jsonb,
 created_at timestamptz not null default now()
);
create index analytics_event_idx on public.analytics_events(event_name,created_at);

create or replace function public.touch_updated_at() returns trigger language plpgsql as $$
begin new.updated_at=now(); return new; end $$;
create trigger profiles_touch before update on public.profiles for each row execute function public.touch_updated_at();
create trigger intents_touch before update on public.intents for each row execute function public.touch_updated_at();
create trigger pulls_touch before update on public.pull_requests for each row execute function public.touch_updated_at();
create trigger conversations_touch before update on public.conversations for each row execute function public.touch_updated_at();
create trigger meetings_touch before update on public.meetings for each row execute function public.touch_updated_at();

create or replace function public.handle_new_user() returns trigger language plpgsql security definer set search_path=public as $$
declare candidate text;
begin
 candidate := lower(regexp_replace(coalesce(new.raw_user_meta_data->>'username',split_part(new.email,'@',1)),'[^a-z0-9_]','','g'));
 if char_length(candidate)<3 then candidate := 'member_' || substr(new.id::text,1,8); end if;
 if exists(select 1 from public.profiles where username=candidate) then candidate := candidate || '_' || substr(new.id::text,1,5); end if;
 insert into public.profiles(id,username,full_name)
 values(new.id,candidate,coalesce(nullif(new.raw_user_meta_data->>'full_name',''),split_part(new.email,'@',1)));
 return new;
end $$;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();

create or replace function public.accept_pull(p_pull_id uuid) returns uuid language plpgsql security definer set search_path=public as $$
declare p public.pull_requests; a uuid; b uuid; c uuid; conv uuid;
begin
 select * into p from public.pull_requests where id=p_pull_id for update;
 if not found or p.receiver_id <> auth.uid() or p.status <> 'pending' then raise exception 'Pull request unavailable'; end if;
 if exists(select 1 from public.blocks where (blocker_id=p.sender_id and blocked_id=p.receiver_id) or (blocker_id=p.receiver_id and blocked_id=p.sender_id)) then raise exception 'Connection unavailable'; end if;
 update public.pull_requests set status='accepted' where id=p_pull_id;
 a := least(p.sender_id,p.receiver_id); b := greatest(p.sender_id,p.receiver_id);
 insert into public.connections(user_a,user_b) values(a,b) on conflict do nothing;
 insert into public.conversations(user_a,user_b) values(a,b) on conflict do nothing returning id into conv;
 if conv is null then select id into conv from public.conversations where user_a=a and user_b=b; end if;
 insert into public.notifications(user_id,actor_id,type,title,body,entity_id)
 values(p.sender_id,p.receiver_id,'pull_accepted','Your Pull was accepted','You can now start a conversation.',p.id);
 return conv;
end $$;

alter table public.profiles enable row level security;
alter table public.intents enable row level security;
alter table public.pull_requests enable row level security;
alter table public.connections enable row level security;
alter table public.conversations enable row level security;
alter table public.messages enable row level security;
alter table public.meetings enable row level security;
alter table public.notifications enable row level security;
alter table public.blocks enable row level security;
alter table public.reports enable row level security;
alter table public.analytics_events enable row level security;

create policy "profiles visible to authenticated" on public.profiles for select to authenticated using (
 not exists(select 1 from public.blocks b where (b.blocker_id=auth.uid() and b.blocked_id=id) or (b.blocker_id=id and b.blocked_id=auth.uid()))
);
create policy "users insert own profile" on public.profiles for insert to authenticated with check(id=auth.uid());
create policy "users update own profile" on public.profiles for update to authenticated using(id=auth.uid()) with check(id=auth.uid());
create policy "intents readable" on public.intents for select to authenticated using(user_id=auth.uid() or status='active');
create policy "intent owner insert" on public.intents for insert to authenticated with check(user_id=auth.uid());
create policy "intent owner update" on public.intents for update to authenticated using(user_id=auth.uid()) with check(user_id=auth.uid());
create policy "intent owner delete" on public.intents for delete to authenticated using(user_id=auth.uid());
create policy "pull participants read" on public.pull_requests for select to authenticated using(sender_id=auth.uid() or receiver_id=auth.uid());
create policy "pull sender create" on public.pull_requests for insert to authenticated with check(sender_id=auth.uid() and not exists(select 1 from public.blocks b where (b.blocker_id=sender_id and b.blocked_id=receiver_id) or (b.blocker_id=receiver_id and b.blocked_id=sender_id)));
create policy "pull participants update" on public.pull_requests for update to authenticated using(sender_id=auth.uid() or receiver_id=auth.uid()) with check(sender_id=auth.uid() or receiver_id=auth.uid());
create policy "connection participants read" on public.connections for select to authenticated using(user_a=auth.uid() or user_b=auth.uid());
create policy "connection participants delete" on public.connections for delete to authenticated using(user_a=auth.uid() or user_b=auth.uid());
create policy "conversation participants read" on public.conversations for select to authenticated using(user_a=auth.uid() or user_b=auth.uid());
create policy "message participants read" on public.messages for select to authenticated using(exists(select 1 from public.conversations c where c.id=conversation_id and (c.user_a=auth.uid() or c.user_b=auth.uid())));
create policy "connected users send messages" on public.messages for insert to authenticated with check(sender_id=auth.uid() and exists(select 1 from public.conversations c where c.id=conversation_id and (c.user_a=auth.uid() or c.user_b=auth.uid())) and not exists(select 1 from public.blocks b join public.conversations c on c.id=conversation_id where (b.blocker_id=c.user_a and b.blocked_id=c.user_b) or (b.blocker_id=c.user_b and b.blocked_id=c.user_a)));
create policy "message recipient mark read" on public.messages for update to authenticated using(exists(select 1 from public.conversations c where c.id=conversation_id and (c.user_a=auth.uid() or c.user_b=auth.uid()))) with check(exists(select 1 from public.conversations c where c.id=conversation_id and (c.user_a=auth.uid() or c.user_b=auth.uid())));
create policy "meeting participants read" on public.meetings for select to authenticated using(proposer_id=auth.uid() or recipient_id=auth.uid());
create policy "meeting proposer create" on public.meetings for insert to authenticated with check(proposer_id=auth.uid() and exists(select 1 from public.connections c where (c.user_a=proposer_id and c.user_b=recipient_id) or (c.user_b=proposer_id and c.user_a=recipient_id)));
create policy "meeting participants update" on public.meetings for update to authenticated using(proposer_id=auth.uid() or recipient_id=auth.uid()) with check(proposer_id=auth.uid() or recipient_id=auth.uid());
create policy "notifications owner read" on public.notifications for select to authenticated using(user_id=auth.uid());
create policy "notifications owner update" on public.notifications for update to authenticated using(user_id=auth.uid()) with check(user_id=auth.uid());
create policy "blocks owner manage" on public.blocks for all to authenticated using(blocker_id=auth.uid()) with check(blocker_id=auth.uid());
create policy "reports owner create" on public.reports for insert to authenticated with check(reporter_id=auth.uid());
create policy "reports owner read" on public.reports for select to authenticated using(reporter_id=auth.uid());
create policy "analytics owner insert" on public.analytics_events for insert to authenticated with check(user_id=auth.uid());
create policy "analytics owner read" on public.analytics_events for select to authenticated using(user_id=auth.uid());

grant usage on schema public to authenticated;
grant select,insert,update,delete on public.profiles,public.intents,public.pull_requests,public.connections,public.conversations,public.messages,public.meetings,public.notifications,public.blocks,public.reports,public.analytics_events to authenticated;
grant usage,select on sequence public.analytics_events_id_seq to authenticated;
grant execute on function public.accept_pull(uuid) to authenticated;

-- Realtime message and notification streams.
alter publication supabase_realtime add table public.messages;
alter publication supabase_realtime add table public.notifications;
