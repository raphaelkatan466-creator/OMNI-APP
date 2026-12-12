-- Add staff-only suspension reads and notify the sender when a friend request is accepted.
grant select on public.omni_member_suspensions to authenticated;
drop policy if exists omni_suspensions_staff_read on public.omni_member_suspensions;
create policy omni_suspensions_staff_read on public.omni_member_suspensions
for select to authenticated
using (private.omni_is_staff());

create or replace function private.omni_notify_friend_accepted()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if old.status = 'pending' and new.status = 'accepted' then
    insert into public.omni_notifications(user_id,kind,title,body,reference_id)
    values(new.requester_id,'friend_accepted','Demande acceptée','Ta demande d’ami OMNI a été acceptée.',new.id);
  end if;
  return new;
end;
$$;
revoke all on function private.omni_notify_friend_accepted() from public,anon,authenticated;
drop trigger if exists omni_friend_accepted_notify on public.omni_friend_requests;
create trigger omni_friend_accepted_notify
after update of status on public.omni_friend_requests
for each row execute function private.omni_notify_friend_accepted();
