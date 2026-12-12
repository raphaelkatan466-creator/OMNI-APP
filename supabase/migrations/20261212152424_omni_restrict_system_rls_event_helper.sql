-- Restrict direct API execution of the existing Supabase RLS event-trigger helper.
-- The event trigger itself remains installed and was verified with a CREATE TABLE test.
revoke execute on function public.rls_auto_enable() from public, anon, authenticated;
