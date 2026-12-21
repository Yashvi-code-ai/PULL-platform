-- Allow a declined/cancelled Pull to be sent again while preventing active/accepted duplicates.
alter table public.pull_requests drop constraint if exists pull_requests_sender_id_receiver_id_key;
create unique index if not exists pull_requests_active_pair_idx
on public.pull_requests(sender_id,receiver_id) where status in ('pending','accepted');

-- Small database-backed write limiter for serverless deployments.
create table public.rate_limits (
 user_id uuid not null references auth.users(id) on delete cascade,
 bucket text not null,
 window_start timestamptz not null,
 request_count integer not null default 0,
 primary key(user_id,bucket)
);
alter table public.rate_limits enable row level security;
revoke all on public.rate_limits from anon,authenticated;
create or replace function public.consume_rate_limit(p_bucket text,p_limit integer,p_window_seconds integer)
returns boolean language plpgsql security definer set search_path=public as $$
declare current_count integer;
begin
 if auth.uid() is null then return false; end if;
 insert into public.rate_limits(user_id,bucket,window_start,request_count)
 values(auth.uid(),p_bucket,now(),1)
 on conflict(user_id,bucket) do update
 set window_start=case when rate_limits.window_start < now() - make_interval(secs=>p_window_seconds) then now() else rate_limits.window_start end,
 request_count=case when rate_limits.window_start < now() - make_interval(secs=>p_window_seconds) then 1 else rate_limits.request_count+1 end
 returning request_count into current_count;
 return current_count <= p_limit;
end $$;
grant execute on function public.consume_rate_limit(text,integer,integer) to authenticated;
