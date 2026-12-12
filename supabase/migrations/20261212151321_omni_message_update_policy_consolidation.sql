-- Merge owner/staff message update policies into one RLS predicate.
drop policy if exists omni_messages_update_own on public.omni_messages;
drop policy if exists omni_messages_update_staff on public.omni_messages;
drop policy if exists omni_messages_update_policy on public.omni_messages;
create policy omni_messages_update_policy on public.omni_messages
for update to authenticated
using (
  private.omni_is_staff()
  or (
    author_id = (select auth.uid())
    and created_at > now() - interval '10 minutes'
    and not is_deleted
  )
)
with check (
  private.omni_is_staff()
  or (
    author_id = (select auth.uid())
    and is_deleted = false
  )
);
