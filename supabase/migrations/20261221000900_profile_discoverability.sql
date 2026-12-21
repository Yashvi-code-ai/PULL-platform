alter table public.profiles add column if not exists is_discoverable boolean not null default true;
create index if not exists profiles_discoverable_idx on public.profiles(is_discoverable) where is_discoverable=true;
create or replace function public.search_people(search_term text)
returns setof public.profiles
language sql stable security invoker set search_path=public as $$
 select p.* from public.profiles p
 where p.id <> auth.uid() and p.is_onboarded=true and p.is_discoverable=true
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
