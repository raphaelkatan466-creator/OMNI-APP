-- OMNI Platform v1: authenticated accounts, private cloud saves, public text community.
-- Apply once to a dedicated Supabase project. No private chat or public photo uploads.

create extension if not exists pgcrypto;
create schema if not exists private;
grant usage on schema private to authenticated;

create table if not exists public.omni_profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  nickname text not null default 'Joueur OMNI'
    check (char_length(btrim(nickname)) between 2 and 20
      and nickname !~ '[<>@/]'
      and nickname !~* '(https?://|www\\.)'),
  avatar text not null default '🤖' check (char_length(avatar) between 1 and 16),
  bio text not null default '' check (char_length(bio) <= 120),
  is_public boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.omni_staff_roles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  role text not null check (role in ('moderator','admin')),
  active boolean not null default true,
  created_at timestamptz not null default now()
);
alter table public.omni_staff_roles enable row level security;
revoke all on public.omni_staff_roles from anon, authenticated;

create or replace function private.omni_is_staff()
returns boolean language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.omni_staff_roles r
    where r.user_id = (select auth.uid()) and r.active
  );
$$;
revoke all on function private.omni_is_staff() from public, anon;
grant execute on function private.omni_is_staff() to authenticated;

create or replace function public.omni_is_moderator()
returns boolean language sql stable security definer set search_path = ''
as $$ select private.omni_is_staff(); $$;
revoke all on function public.omni_is_moderator() from public, anon;
grant execute on function public.omni_is_moderator() to authenticated;

create table if not exists public.omni_member_suspensions (
  user_id uuid primary key references auth.users(id) on delete cascade,
  reason_code text not null default 'community_rules',
  suspended_until timestamptz,
  created_at timestamptz not null default now()
);
alter table public.omni_member_suspensions enable row level security;
revoke all on public.omni_member_suspensions from anon, authenticated;

create or replace function private.omni_is_suspended(target_user uuid)
returns boolean language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.omni_member_suspensions s
    where s.user_id = target_user
      and (s.suspended_until is null or s.suspended_until > now())
  );
$$;
revoke all on function private.omni_is_suspended(uuid) from public, anon;
grant execute on function private.omni_is_suspended(uuid) to authenticated;

create or replace function private.omni_handle_new_user()
returns trigger language plpgsql security definer set search_path = ''
as $$
declare clean_nickname text;
begin
  clean_nickname := left(
    regexp_replace(coalesce(new.raw_user_meta_data ->> 'nickname', ''), '[^[:alnum:] _-]', '', 'g'),
    20
  );
  if char_length(btrim(clean_nickname)) < 2 then clean_nickname := 'Joueur OMNI'; end if;
  insert into public.omni_profiles (id,nickname,avatar)
  values (new.id,clean_nickname,'🤖')
  on conflict (id) do nothing;
  return new;
end;
$$;
drop trigger if exists omni_auth_user_created on auth.users;
create trigger omni_auth_user_created after insert on auth.users
for each row execute function private.omni_handle_new_user();

alter table public.omni_profiles enable row level security;
revoke all on public.omni_profiles from anon, authenticated;
grant select,insert,update on public.omni_profiles to authenticated;
drop policy if exists omni_profile_read on public.omni_profiles;
create policy omni_profile_read on public.omni_profiles for select to authenticated
using (id = (select auth.uid()) or is_public = true);
drop policy if exists omni_profile_insert on public.omni_profiles;
create policy omni_profile_insert on public.omni_profiles for insert to authenticated
with check (id = (select auth.uid()));
drop policy if exists omni_profile_update on public.omni_profiles;
create policy omni_profile_update on public.omni_profiles for update to authenticated
using (id = (select auth.uid())) with check (id = (select auth.uid()));

create table if not exists public.omni_player_saves (
  user_id uuid primary key references auth.users(id) on delete cascade,
  schema_version integer not null default 1 check (schema_version between 1 and 20),
  save_data jsonb not null default '{}'::jsonb check (pg_column_size(save_data) < 1500000),
  updated_at timestamptz not null default now()
);
alter table public.omni_player_saves enable row level security;
revoke all on public.omni_player_saves from anon, authenticated;
grant select,insert,update on public.omni_player_saves to authenticated;
drop policy if exists omni_save_select_own on public.omni_player_saves;
create policy omni_save_select_own on public.omni_player_saves for select to authenticated
using (user_id = (select auth.uid()));
drop policy if exists omni_save_insert_own on public.omni_player_saves;
create policy omni_save_insert_own on public.omni_player_saves for insert to authenticated
with check (user_id = (select auth.uid()));
drop policy if exists omni_save_update_own on public.omni_player_saves;
create policy omni_save_update_own on public.omni_player_saves for update to authenticated
using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- Private profile-photo storage. A user can only read/write their own folder.
insert into storage.buckets (id,name,public,file_size_limit,allowed_mime_types)
values ('omni-profile-photos','omni-profile-photos',false,1048576,
  array['image/webp','image/jpeg','image/png'])
on conflict (id) do update set public=false,file_size_limit=1048576,
  allowed_mime_types=array['image/webp','image/jpeg','image/png'];
drop policy if exists omni_photo_read_own on storage.objects;
create policy omni_photo_read_own on storage.objects for select to authenticated
using (bucket_id='omni-profile-photos' and (storage.foldername(name))[1]=(select auth.uid())::text);
drop policy if exists omni_photo_insert_own on storage.objects;
create policy omni_photo_insert_own on storage.objects for insert to authenticated
with check (bucket_id='omni-profile-photos' and (storage.foldername(name))[1]=(select auth.uid())::text);
drop policy if exists omni_photo_update_own on storage.objects;
create policy omni_photo_update_own on storage.objects for update to authenticated
using (bucket_id='omni-profile-photos' and (storage.foldername(name))[1]=(select auth.uid())::text)
with check (bucket_id='omni-profile-photos' and (storage.foldername(name))[1]=(select auth.uid())::text);
drop policy if exists omni_photo_delete_own on storage.objects;
create policy omni_photo_delete_own on storage.objects for delete to authenticated
using (bucket_id='omni-profile-photos' and (storage.foldername(name))[1]=(select auth.uid())::text);

create table if not exists public.omni_channels (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9-]{2,32}$'),
  title text not null check (char_length(title) between 2 and 40),
  description text not null default '' check (char_length(description) <= 160),
  position smallint not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);
alter table public.omni_channels enable row level security;
revoke all on public.omni_channels from anon, authenticated;
grant select on public.omni_channels to authenticated;
drop policy if exists omni_channels_read_active on public.omni_channels;
create policy omni_channels_read_active on public.omni_channels for select to authenticated using (is_active=true);
insert into public.omni_channels(slug,title,description,position) values
 ('general','Place centrale','Discussions générales autour d’OMNI.',1),
 ('jeux','Jeux & astuces','Parle des mini-jeux et de tes records.',2),
 ('idees','Idées & améliorations','Propose des fonctionnalités et signale les bugs.',3),
 ('creations','Créations','Partage tes idées par texte uniquement.',4),
 ('annonces','Annonces OMNI','Informations et événements du projet.',5)
on conflict (slug) do update set title=excluded.title,description=excluded.description,
 position=excluded.position,is_active=true;

create table if not exists public.omni_user_blocks (
  blocker_id uuid not null references auth.users(id) on delete cascade,
  blocked_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (blocker_id,blocked_id),
  check (blocker_id <> blocked_id)
);
alter table public.omni_user_blocks enable row level security;
revoke all on public.omni_user_blocks from anon,authenticated;
grant select,insert,delete on public.omni_user_blocks to authenticated;
drop policy if exists omni_blocks_read_own on public.omni_user_blocks;
create policy omni_blocks_read_own on public.omni_user_blocks for select to authenticated
using (blocker_id=(select auth.uid()));
drop policy if exists omni_blocks_insert_own on public.omni_user_blocks;
create policy omni_blocks_insert_own on public.omni_user_blocks for insert to authenticated
with check (blocker_id=(select auth.uid()));
drop policy if exists omni_blocks_delete_own on public.omni_user_blocks;
create policy omni_blocks_delete_own on public.omni_user_blocks for delete to authenticated
using (blocker_id=(select auth.uid()));

create or replace function private.omni_is_blocked_between(other_user uuid)
returns boolean language sql stable security definer set search_path = ''
as $$
 select exists (
   select 1 from public.omni_user_blocks b
   where (b.blocker_id=(select auth.uid()) and b.blocked_id=other_user)
      or (b.blocker_id=other_user and b.blocked_id=(select auth.uid()))
 );
$$;
revoke all on function private.omni_is_blocked_between(uuid) from public,anon;
grant execute on function private.omni_is_blocked_between(uuid) to authenticated;

create table if not exists public.omni_messages (
  id uuid primary key default gen_random_uuid(),
  channel_id uuid not null references public.omni_channels(id) on delete cascade,
  author_id uuid not null references auth.users(id) on delete cascade,
  parent_message_id uuid references public.omni_messages(id) on delete set null,
  content text not null check (char_length(btrim(content)) between 1 and 500)
    check (content !~* '(https?://|www\\.|[[:alnum:]._%+-]+@[[:alnum:].-]+\\.[[:alpha:]]{2,})'),
  is_deleted boolean not null default false,
  created_at timestamptz not null default now(),
  edited_at timestamptz
);
create index if not exists omni_messages_channel_created_idx on public.omni_messages(channel_id,created_at desc);
create index if not exists omni_messages_author_created_idx on public.omni_messages(author_id,created_at desc);

create or replace function private.omni_validate_message()
returns trigger language plpgsql security definer set search_path = ''
as $$
declare parent_channel uuid; parent_author uuid; recent_count integer;
begin
  if private.omni_is_suspended(new.author_id) then raise exception 'Ce compte ne peut pas publier actuellement.'; end if;
  if char_length(btrim(new.content)) < 1 or char_length(new.content) > 500 then
    raise exception 'Les messages doivent contenir entre 1 et 500 caractères.';
  end if;
  if new.content ~* '(https?://|www\\.|[[:alnum:]._%+-]+@[[:alnum:].-]+\\.[[:alpha:]]{2,})' then
    raise exception 'Les liens et adresses e-mail ne sont pas autorisés.';
  end if;
  if new.parent_message_id is not null then
    select m.channel_id,m.author_id into parent_channel,parent_author
    from public.omni_messages m where m.id=new.parent_message_id and not m.is_deleted;
    if parent_channel is null or parent_channel <> new.channel_id then
      raise exception 'Cette réponse ne correspond pas à un message actif de ce salon.';
    end if;
    if private.omni_is_blocked_between(parent_author) then raise exception 'Cette conversation n’est pas disponible.'; end if;
  end if;
  select count(*) into recent_count from public.omni_messages m
  where m.author_id=new.author_id and m.created_at > now()-interval '30 seconds';
  if recent_count >= 5 then raise exception 'Tu envoies des messages trop rapidement. Fais une courte pause.'; end if;
  return new;
end;
$$;
drop trigger if exists omni_message_validate on public.omni_messages;
create trigger omni_message_validate before insert on public.omni_messages
for each row execute function private.omni_validate_message();

alter table public.omni_messages enable row level security;
revoke all on public.omni_messages from anon,authenticated;
grant select,insert,update on public.omni_messages to authenticated;
drop policy if exists omni_messages_read on public.omni_messages;
create policy omni_messages_read on public.omni_messages for select to authenticated
using ((is_deleted=false or author_id=(select auth.uid()) or (select private.omni_is_staff()))
  and not (select private.omni_is_blocked_between(author_id)));
drop policy if exists omni_messages_insert on public.omni_messages;
create policy omni_messages_insert on public.omni_messages for insert to authenticated
with check (author_id=(select auth.uid())
  and exists(select 1 from public.omni_channels c where c.id=channel_id and c.is_active)
  and not (select private.omni_is_suspended((select auth.uid()))));
drop policy if exists omni_messages_update_own on public.omni_messages;
create policy omni_messages_update_own on public.omni_messages for update to authenticated
using (author_id=(select auth.uid()) and created_at>now()-interval '10 minutes' and not is_deleted)
with check (author_id=(select auth.uid()) and is_deleted=false);

create table if not exists public.omni_reactions (
  message_id uuid not null references public.omni_messages(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  emoji text not null check (emoji in ('👍','❤️','😂','✨','💡')),
  created_at timestamptz not null default now(),
  primary key(message_id,user_id,emoji)
);
alter table public.omni_reactions enable row level security;
revoke all on public.omni_reactions from anon,authenticated;
grant select,insert,delete on public.omni_reactions to authenticated;
drop policy if exists omni_reactions_read on public.omni_reactions;
create policy omni_reactions_read on public.omni_reactions for select to authenticated using(true);
drop policy if exists omni_reactions_insert on public.omni_reactions;
create policy omni_reactions_insert on public.omni_reactions for insert to authenticated
with check (user_id=(select auth.uid())
  and exists(select 1 from public.omni_messages m where m.id=message_id and not m.is_deleted));
drop policy if exists omni_reactions_delete on public.omni_reactions;
create policy omni_reactions_delete on public.omni_reactions for delete to authenticated
using(user_id=(select auth.uid()));

create table if not exists public.omni_notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  kind text not null check(kind in ('reply','reaction','friend_request','friend_accepted','moderation')),
  title text not null check(char_length(title)<=80),
  body text not null default '' check(char_length(body)<=180),
  reference_id uuid,
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);

create or replace function private.omni_guard_notification_update()
returns trigger language plpgsql set search_path = ''
as $$
begin
  if (new.id,new.user_id,new.kind,new.title,new.body,new.reference_id,new.created_at)
     is distinct from
     (old.id,old.user_id,old.kind,old.title,old.body,old.reference_id,old.created_at) then
    raise exception 'Le contenu d’une notification ne peut pas être modifié.';
  end if;
  if old.is_read and not new.is_read then
    raise exception 'Une notification déjà lue ne peut pas redevenir non lue.';
  end if;
  return new;
end;
$$;
revoke all on function private.omni_guard_notification_update() from public,anon,authenticated;
drop trigger if exists omni_notification_update_guard on public.omni_notifications;
create trigger omni_notification_update_guard
before update on public.omni_notifications
for each row execute function private.omni_guard_notification_update();
create index if not exists omni_notifications_user_created_idx on public.omni_notifications(user_id,created_at desc);
alter table public.omni_notifications enable row level security;
revoke all on public.omni_notifications from anon,authenticated;
grant select,update on public.omni_notifications to authenticated;
drop policy if exists omni_notifications_read_own on public.omni_notifications;
create policy omni_notifications_read_own on public.omni_notifications for select to authenticated
using(user_id=(select auth.uid()));
drop policy if exists omni_notifications_update_own on public.omni_notifications;
create policy omni_notifications_update_own on public.omni_notifications for update to authenticated
using(user_id=(select auth.uid())) with check(user_id=(select auth.uid()));

create or replace function private.omni_notify_reply()
returns trigger language plpgsql security definer set search_path = ''
as $$
declare parent_author uuid;
begin
  if new.parent_message_id is null then return new; end if;
  select author_id into parent_author from public.omni_messages
  where id=new.parent_message_id and not is_deleted;
  if parent_author is not null and parent_author<>new.author_id then
    insert into public.omni_notifications(user_id,kind,title,body,reference_id)
    values(parent_author,'reply','Nouvelle réponse','Quelqu’un a répondu à ton message OMNI.',new.id);
  end if;
  return new;
end;
$$;
drop trigger if exists omni_message_notify_reply on public.omni_messages;
create trigger omni_message_notify_reply after insert on public.omni_messages
for each row execute function private.omni_notify_reply();

create or replace function private.omni_notify_reaction()
returns trigger language plpgsql security definer set search_path = ''
as $$
declare target_author uuid;
begin
  select author_id into target_author from public.omni_messages where id=new.message_id;
  if target_author is not null and target_author<>new.user_id then
    insert into public.omni_notifications(user_id,kind,title,body,reference_id)
    values(target_author,'reaction','Nouvelle réaction','Quelqu’un a réagi à ton message.',new.message_id);
  end if;
  return new;
end;
$$;
drop trigger if exists omni_reaction_notify on public.omni_reactions;
create trigger omni_reaction_notify after insert on public.omni_reactions
for each row execute function private.omni_notify_reaction();

create table if not exists public.omni_reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references auth.users(id) on delete cascade,
  reported_user_id uuid references auth.users(id) on delete set null,
  message_id uuid references public.omni_messages(id) on delete set null,
  reason text not null check(reason in ('harassment','personal_info','spam','inappropriate','other')),
  details text not null default '' check(char_length(details)<=240),
  status text not null default 'open' check(status in ('open','reviewing','actioned','dismissed')),
  created_at timestamptz not null default now(),
  reviewed_at timestamptz
);
alter table public.omni_reports enable row level security;
revoke all on public.omni_reports from anon,authenticated;
grant select,insert on public.omni_reports to authenticated;
drop policy if exists omni_reports_insert_own on public.omni_reports;
create policy omni_reports_insert_own on public.omni_reports for insert to authenticated
with check(reporter_id=(select auth.uid()) and (reported_user_id is null or reported_user_id<>(select auth.uid())));
drop policy if exists omni_reports_read_own_or_staff on public.omni_reports;
create policy omni_reports_read_own_or_staff on public.omni_reports for select to authenticated
using(reporter_id=(select auth.uid()) or (select private.omni_is_staff()));

create or replace function public.omni_moderate_message(p_message_id uuid,p_hide boolean)
returns boolean language plpgsql security definer set search_path = ''
as $$
begin
  if not private.omni_is_staff() then raise exception 'Action réservée à la modération OMNI.'; end if;
  update public.omni_messages set is_deleted=p_hide where id=p_message_id;
  return found;
end;
$$;
revoke all on function public.omni_moderate_message(uuid,boolean) from public,anon;
grant execute on function public.omni_moderate_message(uuid,boolean) to authenticated;

create or replace function public.omni_review_report(p_report_id uuid,p_status text)
returns boolean language plpgsql security definer set search_path = ''
as $$
begin
  if not private.omni_is_staff() then raise exception 'Action réservée à la modération OMNI.'; end if;
  if p_status not in ('reviewing','actioned','dismissed') then raise exception 'Statut de signalement invalide.'; end if;
  update public.omni_reports set status=p_status,reviewed_at=now() where id=p_report_id;
  return found;
end;
$$;
revoke all on function public.omni_review_report(uuid,text) from public,anon;
grant execute on function public.omni_review_report(uuid,text) to authenticated;

create or replace function public.omni_suspend_member(p_user_id uuid,p_until timestamptz)
returns boolean language plpgsql security definer set search_path = ''
as $$
begin
  if not private.omni_is_staff() then raise exception 'Action réservée à la modération OMNI.'; end if;
  if p_user_id=(select auth.uid()) then raise exception 'Tu ne peux pas suspendre ton propre compte.'; end if;
  insert into public.omni_member_suspensions(user_id,reason_code,suspended_until)
  values(p_user_id,'community_rules',p_until)
  on conflict(user_id) do update set suspended_until=excluded.suspended_until;
  return true;
end;
$$;
revoke all on function public.omni_suspend_member(uuid,timestamptz) from public,anon;
grant execute on function public.omni_suspend_member(uuid,timestamptz) to authenticated;

create table if not exists public.omni_friend_requests (
  id uuid primary key default gen_random_uuid(),
  requester_id uuid not null references auth.users(id) on delete cascade,
  recipient_id uuid not null references auth.users(id) on delete cascade,
  status text not null default 'pending' check(status in ('pending','accepted','declined')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check(requester_id<>recipient_id),
  unique(requester_id,recipient_id)
);

create or replace function private.omni_guard_friend_request_update()
returns trigger language plpgsql set search_path = ''
as $$
begin
  if new.id is distinct from old.id
    or new.requester_id is distinct from old.requester_id
    or new.recipient_id is distinct from old.recipient_id
    or new.created_at is distinct from old.created_at then
    raise exception 'Les participants et la date d’une demande sont immuables.';
  end if;
  if old.status <> 'pending' or new.status not in ('accepted','declined') then
    raise exception 'Seule une demande en attente peut être acceptée ou refusée.';
  end if;
  new.updated_at := now();
  return new;
end;
$$;
revoke all on function private.omni_guard_friend_request_update() from public,anon,authenticated;
drop trigger if exists omni_friend_request_update_guard on public.omni_friend_requests;
create trigger omni_friend_request_update_guard
before update on public.omni_friend_requests
for each row execute function private.omni_guard_friend_request_update();
create index if not exists omni_friend_requests_recipient_idx on public.omni_friend_requests(recipient_id,status,created_at desc);
alter table public.omni_friend_requests enable row level security;
revoke all on public.omni_friend_requests from anon,authenticated;
grant select,insert,update on public.omni_friend_requests to authenticated;
drop policy if exists omni_friend_requests_read_participant on public.omni_friend_requests;
create policy omni_friend_requests_read_participant on public.omni_friend_requests for select to authenticated
using(requester_id=(select auth.uid()) or recipient_id=(select auth.uid()));
drop policy if exists omni_friend_requests_insert_self on public.omni_friend_requests;
create policy omni_friend_requests_insert_self on public.omni_friend_requests for insert to authenticated
with check(requester_id=(select auth.uid()) and not (select private.omni_is_blocked_between(recipient_id)));
drop policy if exists omni_friend_requests_answer on public.omni_friend_requests;
create policy omni_friend_requests_answer on public.omni_friend_requests for update to authenticated
using(recipient_id=(select auth.uid()) and status='pending')
with check(recipient_id=(select auth.uid()) and status in ('accepted','declined'));

create or replace function private.omni_notify_friend_request()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  insert into public.omni_notifications(user_id,kind,title,body,reference_id)
  values(new.recipient_id,'friend_request','Demande d’ami','Une personne souhaite rejoindre ta liste d’amis OMNI.',new.id);
  return new;
end;
$$;
drop trigger if exists omni_friend_notify on public.omni_friend_requests;
create trigger omni_friend_notify after insert on public.omni_friend_requests
for each row execute function private.omni_notify_friend_request();

create table if not exists public.omni_weekly_challenges (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null check(char_length(title)<=80),
  description text not null check(char_length(description)<=240),
  game_id text not null check(game_id in ('pizza','snake','simon','memory','pong','2048','space','quiz','arcade','explore')),
  target_value bigint not null default 1 check(target_value between 1 and 1000000000),
  starts_at timestamptz not null default now(),
  ends_at timestamptz not null,
  is_active boolean not null default true
);
alter table public.omni_weekly_challenges enable row level security;
revoke all on public.omni_weekly_challenges from anon,authenticated;
grant select on public.omni_weekly_challenges to authenticated;
drop policy if exists omni_weekly_challenges_read on public.omni_weekly_challenges;
create policy omni_weekly_challenges_read on public.omni_weekly_challenges for select to authenticated
using(is_active=true and ends_at>now());
insert into public.omni_weekly_challenges(slug,title,description,game_id,target_value,starts_at,ends_at) values
 ('week-explore-01','Explorateur OMNI','Explore plusieurs modules et note tes découvertes.','explore',4,date_trunc('week',now()),date_trunc('week',now())+interval '7 days'),
 ('week-snake-01','Pilote du Snake','Partage ton meilleur score de Snake de la semaine.','snake',20,date_trunc('week',now()),date_trunc('week',now())+interval '7 days'),
 ('week-pizza-01','Four en activité','Partage ton meilleur total de clics Pizza Clicker.','pizza',100,date_trunc('week',now()),date_trunc('week',now())+interval '7 days')
on conflict(slug) do update set title=excluded.title,description=excluded.description,game_id=excluded.game_id,
 target_value=excluded.target_value,starts_at=excluded.starts_at,ends_at=excluded.ends_at,is_active=true;

create table if not exists public.omni_challenge_members (
  challenge_id uuid not null references public.omni_weekly_challenges(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  joined_at timestamptz not null default now(),
  primary key(challenge_id,user_id)
);
alter table public.omni_challenge_members enable row level security;
revoke all on public.omni_challenge_members from anon,authenticated;
grant select,insert,delete on public.omni_challenge_members to authenticated;
drop policy if exists omni_challenge_members_read on public.omni_challenge_members;
create policy omni_challenge_members_read on public.omni_challenge_members for select to authenticated using(true);
drop policy if exists omni_challenge_members_join on public.omni_challenge_members;
create policy omni_challenge_members_join on public.omni_challenge_members for insert to authenticated
with check(user_id=(select auth.uid()));
drop policy if exists omni_challenge_members_leave on public.omni_challenge_members;
create policy omni_challenge_members_leave on public.omni_challenge_members for delete to authenticated
using(user_id=(select auth.uid()));

create table if not exists public.omni_score_entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  game_id text not null check(game_id in ('pizza','snake','simon','memory','pong','2048','space','quiz')),
  score bigint not null check(score between 0 and 1000000000),
  verification_status text not null default 'unverified' check(verification_status='unverified'),
  created_at timestamptz not null default now()
);
create index if not exists omni_score_entries_game_created_idx on public.omni_score_entries(game_id,created_at desc,score desc);
alter table public.omni_score_entries enable row level security;
revoke all on public.omni_score_entries from anon,authenticated;
grant select,insert,delete on public.omni_score_entries to authenticated;
drop policy if exists omni_scores_read on public.omni_score_entries;
create policy omni_scores_read on public.omni_score_entries for select to authenticated
using(created_at>now()-interval '7 days');
drop policy if exists omni_scores_insert_own on public.omni_score_entries;
create policy omni_scores_insert_own on public.omni_score_entries for insert to authenticated
with check(user_id=(select auth.uid()) and verification_status='unverified');
drop policy if exists omni_scores_delete_own on public.omni_score_entries;
create policy omni_scores_delete_own on public.omni_score_entries for delete to authenticated
using(user_id=(select auth.uid()));

create table if not exists public.omni_friend_challenges (
  id uuid primary key default gen_random_uuid(),
  creator_id uuid not null references auth.users(id) on delete cascade,
  opponent_id uuid not null references auth.users(id) on delete cascade,
  game_id text not null check(game_id in ('pizza','snake','simon','memory','pong','2048','space','quiz')),
  title text not null check(char_length(title) between 3 and 80),
  target_score bigint not null check(target_score between 1 and 1000000000),
  status text not null default 'pending' check(status in ('pending','accepted','declined','finished')),
  created_at timestamptz not null default now(),
  ends_at timestamptz not null default now()+interval '7 days',
  check(creator_id<>opponent_id)
);

create or replace function private.omni_guard_friend_challenge_update()
returns trigger language plpgsql set search_path = ''
as $$
begin
  if new.id is distinct from old.id
    or new.creator_id is distinct from old.creator_id
    or new.opponent_id is distinct from old.opponent_id
    or new.game_id is distinct from old.game_id
    or new.title is distinct from old.title
    or new.target_score is distinct from old.target_score
    or new.created_at is distinct from old.created_at
    or new.ends_at is distinct from old.ends_at then
    raise exception 'Les paramètres d’un défi sont immuables après sa création.';
  end if;
  if old.status <> 'pending' or new.status not in ('accepted','declined') then
    raise exception 'Seul un défi en attente peut être accepté ou refusé.';
  end if;
  return new;
end;
$$;
revoke all on function private.omni_guard_friend_challenge_update() from public,anon,authenticated;
drop trigger if exists omni_friend_challenge_update_guard on public.omni_friend_challenges;
create trigger omni_friend_challenge_update_guard
before update on public.omni_friend_challenges
for each row execute function private.omni_guard_friend_challenge_update();
alter table public.omni_friend_challenges enable row level security;
revoke all on public.omni_friend_challenges from anon,authenticated;
grant select,insert,update on public.omni_friend_challenges to authenticated;
drop policy if exists omni_friend_challenges_read on public.omni_friend_challenges;
create policy omni_friend_challenges_read on public.omni_friend_challenges for select to authenticated
using(creator_id=(select auth.uid()) or opponent_id=(select auth.uid()));
drop policy if exists omni_friend_challenges_create on public.omni_friend_challenges;
create policy omni_friend_challenges_create on public.omni_friend_challenges for insert to authenticated
with check(creator_id=(select auth.uid())
  and not (select private.omni_is_blocked_between(opponent_id))
  and exists(
    select 1 from public.omni_friend_requests f
    where f.status='accepted' and
    ((f.requester_id=(select auth.uid()) and f.recipient_id=opponent_id)
      or (f.recipient_id=(select auth.uid()) and f.requester_id=opponent_id))
  ));
drop policy if exists omni_friend_challenges_answer on public.omni_friend_challenges;
create policy omni_friend_challenges_answer on public.omni_friend_challenges for update to authenticated
using(opponent_id=(select auth.uid()) and status='pending')
with check(opponent_id=(select auth.uid()) and status in ('accepted','declined'));

create table if not exists public.omni_events (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null check(char_length(title)<=80),
  description text not null check(char_length(description)<=240),
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  is_active boolean not null default true
);
alter table public.omni_events enable row level security;
revoke all on public.omni_events from anon,authenticated;
grant select on public.omni_events to authenticated;
drop policy if exists omni_events_read_active on public.omni_events;
create policy omni_events_read_active on public.omni_events for select to authenticated
using(is_active=true and ends_at>now());

-- Add messages to Realtime if the default publication exists.
do $$
begin
  if exists(select 1 from pg_publication where pubname='supabase_realtime')
     and not exists(select 1 from pg_publication_tables where pubname='supabase_realtime'
       and schemaname='public' and tablename='omni_messages') then
    execute 'alter publication supabase_realtime add table public.omni_messages';
  end if;
exception when undefined_object then null;
end
$$;

-- All tables above have RLS enabled. Anonymous users receive no access.
