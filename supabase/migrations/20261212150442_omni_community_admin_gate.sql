-- Keep the OMNI community closed until an explicit active admin is appointed.
create or replace function private.omni_has_admin()
returns boolean
language sql stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.omni_staff_roles r
    where r.role = 'admin' and r.active = true
  );
$$;
revoke all on function private.omni_has_admin() from public, anon;
grant execute on function private.omni_has_admin() to authenticated;

create or replace function public.omni_community_ready()
returns boolean
language sql stable
security invoker
set search_path = ''
as $$
  select private.omni_has_admin();
$$;
revoke all on function public.omni_community_ready() from public, anon;
grant execute on function public.omni_community_ready() to authenticated;

drop policy if exists omni_messages_read on public.omni_messages;
create policy omni_messages_read on public.omni_messages
for select to authenticated
using (
  private.omni_has_admin()
  and (is_deleted = false or author_id = (select auth.uid()) or private.omni_is_staff())
  and not (select private.omni_is_blocked_between(author_id))
);

drop policy if exists omni_messages_insert on public.omni_messages;
create policy omni_messages_insert on public.omni_messages
for insert to authenticated
with check (
  private.omni_has_admin()
  and author_id = (select auth.uid())
  and exists(select 1 from public.omni_channels c where c.id = channel_id and c.is_active)
  and not (select private.omni_is_suspended((select auth.uid())))
);

drop policy if exists omni_reactions_insert on public.omni_reactions;
create policy omni_reactions_insert on public.omni_reactions
for insert to authenticated
with check (
  private.omni_has_admin()
  and user_id = (select auth.uid())
  and exists(select 1 from public.omni_messages m where m.id = message_id and not m.is_deleted)
);
