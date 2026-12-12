-- Publish private user notifications and reactions to Realtime.
-- RLS continues to restrict each subscriber to rows they may read.
do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    if not exists (
      select 1 from pg_publication_tables
      where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'omni_reactions'
    ) then
      execute 'alter publication supabase_realtime add table public.omni_reactions';
    end if;
    if not exists (
      select 1 from pg_publication_tables
      where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'omni_notifications'
    ) then
      execute 'alter publication supabase_realtime add table public.omni_notifications';
    end if;
  end if;
end
$$;
