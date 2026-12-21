-- Enforce discoverability at the row level, while allowing self and existing connections.
drop policy if exists "profiles visible to authenticated" on public.profiles;
create policy "profiles visible to authenticated" on public.profiles for select to authenticated using (
 (id=auth.uid() or is_discoverable or exists(
   select 1 from public.connections c
   where (c.user_a=auth.uid() and c.user_b=id) or (c.user_b=auth.uid() and c.user_a=id)
 ))
 and not exists(select 1 from public.blocks b where (b.blocker_id=auth.uid() and b.blocked_id=id) or (b.blocker_id=id and b.blocked_id=auth.uid()))
 and not exists(select 1 from public.passes ps where ps.user_id=auth.uid() and ps.passed_user_id=id)
);
