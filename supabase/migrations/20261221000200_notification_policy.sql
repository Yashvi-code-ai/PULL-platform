-- Authenticated users may create notifications only as themselves, for another account.
create policy "actor can notify another user" on public.notifications
for insert to authenticated
with check(actor_id = auth.uid() and user_id <> auth.uid());
