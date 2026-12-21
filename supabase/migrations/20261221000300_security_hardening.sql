-- Tighten mutation permissions and ensure removed/blocked connections cannot keep chatting.
drop policy if exists "pull participants update" on public.pull_requests;
create policy "receiver may decline pull" on public.pull_requests for update to authenticated
using(receiver_id=auth.uid() and status='pending')
with check(receiver_id=auth.uid() and status in ('pending','declined'));
create policy "sender may cancel pull" on public.pull_requests for update to authenticated
using(sender_id=auth.uid() and status='pending')
with check(sender_id=auth.uid() and status in ('pending','cancelled'));

create policy "conversation participants delete" on public.conversations for delete to authenticated
using(user_a=auth.uid() or user_b=auth.uid());

revoke update on public.messages from authenticated;
grant update(read_at) on public.messages to authenticated;
revoke update on public.notifications from authenticated;
grant update(read_at) on public.notifications to authenticated;
revoke update on public.pull_requests from authenticated;
grant update(status) on public.pull_requests to authenticated;
revoke update on public.meetings from authenticated;
grant update(status,scheduled_at,duration_minutes,message,meeting_url) on public.meetings to authenticated;
