-- Agent limits & ramp preferences (settings UI)
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS daily_connection_limit int NOT NULL DEFAULT 15,
  ADD COLUMN IF NOT EXISTS daily_message_limit int NOT NULL DEFAULT 40,
  ADD COLUMN IF NOT EXISTS agent_ramp_speed text NOT NULL DEFAULT 'moderate';
