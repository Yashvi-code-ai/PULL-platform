-- Pass/dismiss is distinct from blocking: hide a discovery candidate without a safety action.
create table public.passes (
 user_id uuid not null references public.profiles(id) on delete cascade,
 passed_user_id uuid not null references public.profiles(id) on delete cascade,
 created_at timestamptz not null default now(),
 primary key(user_id,passed_user_id),
 check(user_id <> passed_user_id)
);
alter table public.passes enable row level security;
create policy "users manage own passes" on public.passes for all to authenticated
using(user_id=auth.uid()) with check(user_id=auth.uid());
grant select,insert,delete on public.passes to authenticated;

drop policy if exists "profiles visible to authenticated" on public.profiles;
create policy "profiles visible to authenticated" on public.profiles for select to authenticated using (
 not exists(select 1 from public.blocks b where (b.blocker_id=auth.uid() and b.blocked_id=id) or (b.blocker_id=id and b.blocked_id=auth.uid()))
 and not exists(select 1 from public.passes ps where ps.user_id=auth.uid() and ps.passed_user_id=id)
);

create index if not exists intents_discovery_search_idx on public.intents using gin (
 to_tsvector('simple',coalesce(title,'') || ' ' || coalesce(description,'') || ' ' || coalesce(person_needed,'') || ' ' || array_to_string(skills,' ') || ' ' || array_to_string(tags,' '))
);
create or replace function public.search_people(search_term text)
returns setof public.profiles
language sql stable security invoker set search_path=public as $$
 select p.* from public.profiles p
 where p.id <> auth.uid() and p.is_onboarded=true
 and (
  to_tsvector('simple',
   coalesce(p.full_name,'') || ' ' || coalesce(p.username,'') || ' ' || coalesce(p.role,'') || ' ' ||
   coalesce(p.bio,'') || ' ' || coalesce(p.location,'') || ' ' || coalesce(p.organization,'') || ' ' ||
   array_to_string(p.skills,' ') || ' ' || array_to_string(p.interests,' ') || ' ' ||
   array_to_string(p.industries,' ') || ' ' || array_to_string(p.looking_for,' ') || ' ' ||
   array_to_string(p.can_offer,' ')
  ) @@ plainto_tsquery('simple',coalesce(search_term,''))
  or exists(select 1 from public.intents i where i.user_id=p.id and i.status='active' and
   to_tsvector('simple',coalesce(i.title,'') || ' ' || coalesce(i.description,'') || ' ' || coalesce(i.person_needed,'') || ' ' || array_to_string(i.skills,' ') || ' ' || array_to_string(i.tags,' '))
   @@ plainto_tsquery('simple',coalesce(search_term,'')))
 )
 order by p.created_at desc limit 100;
$$;
grant execute on function public.search_people(text) to authenticated;
