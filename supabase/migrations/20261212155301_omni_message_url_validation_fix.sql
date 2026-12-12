-- Fix server-side rejection of URLs and e-mail addresses in public messages.
-- The old pattern was double-escaped and did not match www.* or e-mail addresses.
create or replace function private.omni_validate_message()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  parent_channel uuid;
  parent_author uuid;
  recent_count integer;
begin
  if private.omni_is_suspended(new.author_id) then
    raise exception 'Ce compte ne peut pas publier actuellement.';
  end if;

  if char_length(btrim(new.content)) < 1 or char_length(new.content) > 500 then
    raise exception 'Les messages doivent contenir entre 1 et 500 caractères.';
  end if;

  if new.content ~* '(https?://|www[.]|[[:alnum:]._%+-]+@[[:alnum:].-]+[.][[:alpha:]]{2,})' then
    raise exception 'Les liens et adresses e-mail ne sont pas autorisés.';
  end if;

  if new.parent_message_id is not null then
    select m.channel_id, m.author_id
      into parent_channel, parent_author
    from public.omni_messages m
    where m.id = new.parent_message_id and not m.is_deleted;

    if parent_channel is null or parent_channel <> new.channel_id then
      raise exception 'Cette réponse ne correspond pas à un message actif de ce salon.';
    end if;

    if private.omni_is_blocked_between(parent_author) then
      raise exception 'Cette conversation n’est pas disponible.';
    end if;
  end if;

  select count(*) into recent_count
  from public.omni_messages m
  where m.author_id = new.author_id
    and m.created_at > now() - interval '30 seconds';

  if recent_count >= 5 then
    raise exception 'Tu envoies des messages trop rapidement. Fais une courte pause.';
  end if;

  return new;
end;
$$;

revoke all on function private.omni_validate_message() from public, anon, authenticated;
