-- OMNI Platform hardening: constrain member edits and expose staff moderation through RLS.
create or replace function public.omni_is_moderator()
returns boolean
language sql stable
security invoker
set search_path = ''
as $$
  select private.omni_is_staff();
$$;
revoke all on function public.omni_is_moderator() from public, anon;
grant execute on function public.omni_is_moderator() to authenticated;

create or replace function private.omni_guard_message_update()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.id is distinct from old.id
    or new.channel_id is distinct from old.channel_id
    or new.author_id is distinct from old.author_id
    or new.parent_message_id is distinct from old.parent_message_id
    or new.created_at is distinct from old.created_at then
    raise exception 'Les informations d’origine du message sont immuables.';
  end if;

  if private.omni_is_staff() then
    if new.content is distinct from old.content
      or new.is_deleted is distinct from old.is_deleted then
      new.edited_at := now();
    else
      new.edited_at := old.edited_at;
    end if;
  else
    if new.is_deleted is distinct from old.is_deleted then
      raise exception 'Seule la modération peut masquer un message.';
    end if;
    if new.edited_at is distinct from old.edited_at then
      raise exception 'La date de modification est gérée automatiquement.';
    end if;
    if new.content is distinct from old.content then
      new.edited_at := now();
    else
      new.edited_at := old.edited_at;
    end if;
  end if;
  return new;
end;
$$;
revoke all on function private.omni_guard_message_update() from public, anon, authenticated;
drop trigger if exists omni_message_update_guard on public.omni_messages;
create trigger omni_message_update_guard
before update on public.omni_messages
for each row execute function private.omni_guard_message_update();

drop policy if exists omni_messages_update_staff on public.omni_messages;
create policy omni_messages_update_staff on public.omni_messages
for update to authenticated
using (private.omni_is_staff())
with check (private.omni_is_staff());

create or replace function private.omni_guard_report_update()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if not private.omni_is_staff() then
    raise exception 'Action réservée à la modération OMNI.';
  end if;
  if new.id is distinct from old.id
    or new.reporter_id is distinct from old.reporter_id
    or new.reported_user_id is distinct from old.reported_user_id
    or new.message_id is distinct from old.message_id
    or new.reason is distinct from old.reason
    or new.details is distinct from old.details
    or new.created_at is distinct from old.created_at then
    raise exception 'Le contenu initial d’un signalement est immuable.';
  end if;
  if old.status = 'open' and new.status not in ('reviewing','actioned','dismissed') then
    raise exception 'Statut de signalement invalide.';
  elsif old.status = 'reviewing' and new.status not in ('actioned','dismissed') then
    raise exception 'Un signalement en cours doit être traité ou classé.';
  elsif old.status in ('actioned','dismissed') then
    raise exception 'Ce signalement a déjà été clôturé.';
  end if;
  new.reviewed_at := now();
  return new;
end;
$$;
revoke all on function private.omni_guard_report_update() from public, anon, authenticated;
grant update on public.omni_reports to authenticated;
drop policy if exists omni_reports_update_staff on public.omni_reports;
create policy omni_reports_update_staff on public.omni_reports
for update to authenticated
using (private.omni_is_staff())
with check (private.omni_is_staff());
drop trigger if exists omni_report_update_guard on public.omni_reports;
create trigger omni_report_update_guard
before update on public.omni_reports
for each row execute function private.omni_guard_report_update();

alter table public.omni_member_suspensions
  drop constraint if exists omni_member_suspensions_reason_code_check;
alter table public.omni_member_suspensions
  add constraint omni_member_suspensions_reason_code_check
  check (reason_code in ('community_rules','spam','harassment','safety'));
grant insert, update on public.omni_member_suspensions to authenticated;
drop policy if exists omni_suspensions_staff_insert on public.omni_member_suspensions;
create policy omni_suspensions_staff_insert on public.omni_member_suspensions
for insert to authenticated
with check (private.omni_is_staff() and user_id <> (select auth.uid()));
drop policy if exists omni_suspensions_staff_update on public.omni_member_suspensions;
create policy omni_suspensions_staff_update on public.omni_member_suspensions
for update to authenticated
using (private.omni_is_staff() and user_id <> (select auth.uid()))
with check (private.omni_is_staff() and user_id <> (select auth.uid()));

create or replace function private.omni_guard_suspension_update()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if not private.omni_is_staff() then
    raise exception 'Action réservée à la modération OMNI.';
  end if;
  if new.user_id is distinct from old.user_id
    or new.created_at is distinct from old.created_at then
    raise exception 'L’identité du compte suspendu est immuable.';
  end if;
  return new;
end;
$$;
revoke all on function private.omni_guard_suspension_update() from public, anon, authenticated;
drop trigger if exists omni_suspension_update_guard on public.omni_member_suspensions;
create trigger omni_suspension_update_guard
before update on public.omni_member_suspensions
for each row execute function private.omni_guard_suspension_update();

drop policy if exists omni_challenge_members_join on public.omni_challenge_members;
create policy omni_challenge_members_join on public.omni_challenge_members
for insert to authenticated
with check (
  user_id = (select auth.uid())
  and exists (
    select 1 from public.omni_weekly_challenges c
    where c.id = challenge_id
      and c.is_active = true
      and c.starts_at <= now()
      and c.ends_at > now()
  )
);

drop function if exists public.omni_moderate_message(uuid, boolean);
drop function if exists public.omni_review_report(uuid, text);
drop function if exists public.omni_suspend_member(uuid, timestamptz);
