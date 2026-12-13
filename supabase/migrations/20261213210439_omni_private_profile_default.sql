-- New OMNI profiles are private by default. Existing rows and their explicit preferences are unchanged.
ALTER TABLE public.omni_profiles
  ALTER COLUMN is_public SET DEFAULT false;
