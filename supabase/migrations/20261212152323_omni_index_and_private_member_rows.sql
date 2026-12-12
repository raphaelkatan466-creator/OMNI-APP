-- OMNI privacy/performance hardening: add FK indexes and keep unverified/member rows private.
create index if not exists omni_challenge_members_user_idx
  on public.omni_challenge_members(user_id);
create index if not exists omni_friend_challenges_creator_idx
  on public.omni_friend_challenges(creator_id);
create index if not exists omni_friend_challenges_opponent_idx
  on public.omni_friend_challenges(opponent_id);
create index if not exists omni_messages_parent_idx
  on public.omni_messages(parent_message_id);
create index if not exists omni_reactions_user_idx
  on public.omni_reactions(user_id);
create index if not exists omni_reports_message_idx
  on public.omni_reports(message_id);
create index if not exists omni_reports_reported_user_idx
  on public.omni_reports(reported_user_id);
create index if not exists omni_reports_reporter_idx
  on public.omni_reports(reporter_id);
create index if not exists omni_score_entries_user_idx
  on public.omni_score_entries(user_id);
create index if not exists omni_user_blocks_blocked_idx
  on public.omni_user_blocks(blocked_id);

drop policy if exists omni_challenge_members_read on public.omni_challenge_members;
create policy omni_challenge_members_read on public.omni_challenge_members
for select to authenticated
using (user_id = (select auth.uid()));

drop policy if exists omni_scores_read on public.omni_score_entries;
create policy omni_scores_read on public.omni_score_entries
for select to authenticated
using (user_id = (select auth.uid()));
