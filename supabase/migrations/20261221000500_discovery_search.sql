-- Full-text discovery across identity, skills, interests, domains and intent vocabulary.
create index if not exists profiles_discovery_search_idx on public.profiles using gin (
 to_tsvector('simple',
  coalesce(full_name,'') || ' ' || coalesce(username,'') || ' ' || coalesce(role,'') || ' ' ||
  coalesce(bio,'') || ' ' || coalesce(location,'') || ' ' || coalesce(organization,'') || ' ' ||
  array_to_string(skills,' ') || ' ' || array_to_string(interests,' ') || ' ' ||
  array_to_string(industries,' ') || ' ' || array_to_string(looking_for,' ') || ' ' ||
  array_to_string(can_offer,' ')
 )
);
create or replace function public.search_people(search_term text)
returns setof public.profiles
language sql stable security invoker set search_path=public as $$
 select p.* from public.profiles p
 where p.id <> auth.uid()
   and p.is_onboarded = true
   and to_tsvector('simple',
    coalesce(p.full_name,'') || ' ' || coalesce(p.username,'') || ' ' || coalesce(p.role,'') || ' ' ||
    coalesce(p.bio,'') || ' ' || coalesce(p.location,'') || ' ' || coalesce(p.organization,'') || ' ' ||
    array_to_string(p.skills,' ') || ' ' || array_to_string(p.interests,' ') || ' ' ||
    array_to_string(p.industries,' ') || ' ' || array_to_string(p.looking_for,' ') || ' ' ||
    array_to_string(p.can_offer,' ')
   ) @@ plainto_tsquery('simple',coalesce(search_term,''))
 order by p.created_at desc
 limit 100;
$$;
grant execute on function public.search_people(text) to authenticated;
