-- Complete privacy-conscious product event coverage.
create or replace function public.handle_new_user() returns trigger language plpgsql security definer set search_path=public as $$
declare candidate text;
begin
 candidate := lower(regexp_replace(coalesce(new.raw_user_meta_data->>'username',split_part(new.email,'@',1)),'[^a-z0-9_]','','g'));
 if char_length(candidate)<3 then candidate := 'member_' || substr(new.id::text,1,8); end if;
 if exists(select 1 from public.profiles where username=candidate) then candidate := candidate || '_' || substr(new.id::text,1,5); end if;
 insert into public.profiles(id,username,full_name)
 values(new.id,candidate,coalesce(nullif(new.raw_user_meta_data->>'full_name',''),split_part(new.email,'@',1)));
 insert into public.analytics_events(user_id,event_name) values(new.id,'signup_completed');
 return new;
end $$;

create or replace function public.accept_pull(p_pull_id uuid) returns uuid language plpgsql security definer set search_path=public as $$
declare p public.pull_requests; a uuid; b uuid; conv uuid;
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
 insert into public.analytics_events(user_id,event_name) values(p.sender_id,'pull_accepted'),(p.sender_id,'conversation_started'),(p.receiver_id,'conversation_started');
 return conv;
end $$;
