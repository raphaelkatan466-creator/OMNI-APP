-- Restrict reaction visibility to messages the current reader can access.
-- The message SELECT policy still applies inside this EXISTS check, including
-- the community readiness gate and member-block rules.
drop policy if exists omni_reactions_read on public.omni_reactions;
create policy omni_reactions_read
on public.omni_reactions
for select to authenticated
using (
  exists (
    select 1
    from public.omni_messages m
    where m.id = omni_reactions.message_id
      and m.is_deleted = false
  )
);
