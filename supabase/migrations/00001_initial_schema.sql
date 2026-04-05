-- GetMyReferral initial schema: tables, RLS, triggers, indexes, realtime

-- ---------------------------------------------------------------------------
-- Tables
-- ---------------------------------------------------------------------------

CREATE TABLE public.profiles (
  user_id uuid PRIMARY KEY REFERENCES auth.users (id) ON DELETE CASCADE,
  full_name text,
  target_roles text[] NOT NULL DEFAULT '{}',
  experience_level text NOT NULL DEFAULT '0-1',
  location text NOT NULL DEFAULT '',
  work_type text NOT NULL DEFAULT 'full_time',
  title_pass_keywords text[] NOT NULL DEFAULT ARRAY[
    'Product', 'Analyst', 'Data', 'Manager', 'Associate', 'Founder'
  ],
  title_fail_keywords text[] NOT NULL DEFAULT ARRAY[
    'Senior', 'Lead', 'Director', 'VP', 'Principal', 'AVP', 'Head of', 'Staff'
  ],
  max_experience_years int NOT NULL DEFAULT 3,
  connection_target_role text NOT NULL DEFAULT '',
  onboarding_completed boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.api_keys (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users (id) ON DELETE CASCADE,
  provider text NOT NULL,
  encrypted_key text NOT NULL,
  iv text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.base_resumes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users (id) ON DELETE CASCADE,
  name text NOT NULL,
  latex_source text NOT NULL,
  compiled_pdf_url text,
  is_default boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.message_templates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users (id) ON DELETE CASCADE,
  name text NOT NULL,
  type text NOT NULL,
  body text NOT NULL,
  delay_days int,
  sort_order int NOT NULL DEFAULT 0,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.campaigns (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users (id) ON DELETE CASCADE,
  name text NOT NULL,
  status text NOT NULL DEFAULT 'created',
  search_params jsonb NOT NULL DEFAULT '{}',
  started_at timestamptz,
  completed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.companies (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  campaign_id uuid NOT NULL REFERENCES public.campaigns (id) ON DELETE CASCADE,
  name text NOT NULL,
  slug text NOT NULL,
  kanban_stage text NOT NULL DEFAULT 'qualified',
  jobs_count int NOT NULL DEFAULT 0,
  connections_sent int NOT NULL DEFAULT 0,
  connections_accepted int NOT NULL DEFAULT 0,
  messages_sent int NOT NULL DEFAULT 0,
  follow_ups_sent int NOT NULL DEFAULT 0,
  responses_received int NOT NULL DEFAULT 0,
  last_activity_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.jobs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL REFERENCES public.companies (id) ON DELETE CASCADE,
  title text NOT NULL,
  job_url text NOT NULL,
  experience_text text NOT NULL DEFAULT '',
  job_type text NOT NULL DEFAULT 'full_time',
  qualification_status text NOT NULL DEFAULT 'pending',
  rejection_reason text,
  raw_jd jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.tailored_resumes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL REFERENCES public.companies (id) ON DELETE CASCADE,
  job_id uuid REFERENCES public.jobs (id),
  base_resume_id uuid NOT NULL REFERENCES public.base_resumes (id),
  latex_source text NOT NULL,
  compiled_pdf_url text,
  shareable_link text,
  changes_summary jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.connections (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL REFERENCES public.companies (id) ON DELETE CASCADE,
  job_id uuid REFERENCES public.jobs (id),
  person_name text NOT NULL,
  profile_url text NOT NULL,
  role_title text NOT NULL DEFAULT '',
  status text NOT NULL DEFAULT 'pending_acceptance',
  degree text NOT NULL DEFAULT '2nd',
  request_sent_at timestamptz,
  accepted_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  connection_id uuid NOT NULL REFERENCES public.connections (id) ON DELETE CASCADE,
  template_id uuid REFERENCES public.message_templates (id) ON DELETE SET NULL,
  message_text text NOT NULL,
  resume_link text,
  type text NOT NULL DEFAULT 'initial',
  status text NOT NULL DEFAULT 'queued',
  sent_at timestamptz,
  verified_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.follow_ups (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  message_id uuid NOT NULL REFERENCES public.messages (id) ON DELETE CASCADE,
  connection_id uuid NOT NULL REFERENCES public.connections (id) ON DELETE CASCADE,
  template_id uuid REFERENCES public.message_templates (id) ON DELETE SET NULL,
  status text NOT NULL DEFAULT 'scheduled',
  scheduled_for timestamptz NOT NULL,
  sent_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.daily_stats (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users (id) ON DELETE CASCADE,
  stat_date date NOT NULL,
  connections_sent int NOT NULL DEFAULT 0,
  messages_sent int NOT NULL DEFAULT 0,
  follow_ups_sent int NOT NULL DEFAULT 0,
  profile_views int NOT NULL DEFAULT 0,
  jobs_scanned int NOT NULL DEFAULT 0,
  UNIQUE (user_id, stat_date)
);

CREATE TABLE public.agent_sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users (id) ON DELETE CASCADE,
  status text NOT NULL DEFAULT 'offline',
  safety_metrics jsonb,
  last_heartbeat timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.tasks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users (id) ON DELETE CASCADE,
  type text NOT NULL,
  campaign_id uuid REFERENCES public.campaigns (id),
  params jsonb NOT NULL DEFAULT '{}',
  status text NOT NULL DEFAULT 'pending',
  created_at timestamptz NOT NULL DEFAULT now()
);

-- ---------------------------------------------------------------------------
-- Indexes
-- ---------------------------------------------------------------------------

CREATE INDEX companies_campaign_id_idx ON public.companies (campaign_id);
CREATE INDEX companies_kanban_stage_idx ON public.companies (kanban_stage);
CREATE INDEX jobs_company_id_idx ON public.jobs (company_id);
CREATE INDEX connections_company_id_idx ON public.connections (company_id);
CREATE INDEX connections_status_idx ON public.connections (status);
CREATE INDEX messages_connection_id_idx ON public.messages (connection_id);
CREATE INDEX follow_ups_connection_id_idx ON public.follow_ups (connection_id);
CREATE INDEX follow_ups_scheduled_for_status_idx ON public.follow_ups (scheduled_for, status);
CREATE INDEX daily_stats_user_id_stat_date_idx ON public.daily_stats (user_id, stat_date);
CREATE INDEX tasks_user_id_status_idx ON public.tasks (user_id, status);

-- ---------------------------------------------------------------------------
-- Triggers: new user profile, profiles.updated_at
-- ---------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (user_id)
  VALUES (new.id);
  RETURN new;
END;
$$;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();

CREATE OR REPLACE FUNCTION public.set_profiles_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  new.updated_at := now();
  RETURN new;
END;
$$;

CREATE TRIGGER profiles_set_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.set_profiles_updated_at();

-- ---------------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------------

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.api_keys ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.base_resumes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.message_templates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.campaigns ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.companies ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.jobs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tailored_resumes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.connections ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.follow_ups ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.daily_stats ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.agent_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tasks ENABLE ROW LEVEL SECURITY;

-- profiles
CREATE POLICY profiles_select_own ON public.profiles FOR SELECT USING (user_id = auth.uid());
CREATE POLICY profiles_insert_own ON public.profiles FOR INSERT WITH CHECK (user_id = auth.uid());
CREATE POLICY profiles_update_own ON public.profiles FOR UPDATE USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());
CREATE POLICY profiles_delete_own ON public.profiles FOR DELETE USING (user_id = auth.uid());

-- api_keys
CREATE POLICY api_keys_select_own ON public.api_keys FOR SELECT USING (user_id = auth.uid());
CREATE POLICY api_keys_insert_own ON public.api_keys FOR INSERT WITH CHECK (user_id = auth.uid());
CREATE POLICY api_keys_update_own ON public.api_keys FOR UPDATE USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());
CREATE POLICY api_keys_delete_own ON public.api_keys FOR DELETE USING (user_id = auth.uid());

-- base_resumes
CREATE POLICY base_resumes_select_own ON public.base_resumes FOR SELECT USING (user_id = auth.uid());
CREATE POLICY base_resumes_insert_own ON public.base_resumes FOR INSERT WITH CHECK (user_id = auth.uid());
CREATE POLICY base_resumes_update_own ON public.base_resumes FOR UPDATE USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());
CREATE POLICY base_resumes_delete_own ON public.base_resumes FOR DELETE USING (user_id = auth.uid());

-- message_templates
CREATE POLICY message_templates_select_own ON public.message_templates FOR SELECT USING (user_id = auth.uid());
CREATE POLICY message_templates_insert_own ON public.message_templates FOR INSERT WITH CHECK (user_id = auth.uid());
CREATE POLICY message_templates_update_own ON public.message_templates FOR UPDATE USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());
CREATE POLICY message_templates_delete_own ON public.message_templates FOR DELETE USING (user_id = auth.uid());

-- campaigns
CREATE POLICY campaigns_select_own ON public.campaigns FOR SELECT USING (user_id = auth.uid());
CREATE POLICY campaigns_insert_own ON public.campaigns FOR INSERT WITH CHECK (user_id = auth.uid());
CREATE POLICY campaigns_update_own ON public.campaigns FOR UPDATE USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());
CREATE POLICY campaigns_delete_own ON public.campaigns FOR DELETE USING (user_id = auth.uid());

-- companies (via campaign ownership)
CREATE POLICY companies_select_own ON public.companies
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.campaigns c
      WHERE c.id = companies.campaign_id AND c.user_id = auth.uid()
    )
  );

CREATE POLICY companies_insert_own ON public.companies
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.campaigns c
      WHERE c.id = companies.campaign_id AND c.user_id = auth.uid()
    )
  );

CREATE POLICY companies_update_own ON public.companies
  FOR UPDATE USING (
    EXISTS (
      SELECT 1 FROM public.campaigns c
      WHERE c.id = companies.campaign_id AND c.user_id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.campaigns c
      WHERE c.id = companies.campaign_id AND c.user_id = auth.uid()
    )
  );

CREATE POLICY companies_delete_own ON public.companies
  FOR DELETE USING (
    EXISTS (
      SELECT 1 FROM public.campaigns c
      WHERE c.id = companies.campaign_id AND c.user_id = auth.uid()
    )
  );

-- jobs (via company -> campaign)
CREATE POLICY jobs_select_own ON public.jobs
  FOR SELECT USING (
    EXISTS (
      SELECT 1
      FROM public.companies co
      JOIN public.campaigns ca ON ca.id = co.campaign_id
      WHERE co.id = jobs.company_id AND ca.user_id = auth.uid()
    )
  );

CREATE POLICY jobs_insert_own ON public.jobs
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1
      FROM public.companies co
      JOIN public.campaigns ca ON ca.id = co.campaign_id
      WHERE co.id = jobs.company_id AND ca.user_id = auth.uid()
    )
  );

CREATE POLICY jobs_update_own ON public.jobs
  FOR UPDATE USING (
    EXISTS (
      SELECT 1
      FROM public.companies co
      JOIN public.campaigns ca ON ca.id = co.campaign_id
      WHERE co.id = jobs.company_id AND ca.user_id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1
      FROM public.companies co
      JOIN public.campaigns ca ON ca.id = co.campaign_id
      WHERE co.id = jobs.company_id AND ca.user_id = auth.uid()
    )
  );

CREATE POLICY jobs_delete_own ON public.jobs
  FOR DELETE USING (
    EXISTS (
      SELECT 1
      FROM public.companies co
      JOIN public.campaigns ca ON ca.id = co.campaign_id
      WHERE co.id = jobs.company_id AND ca.user_id = auth.uid()
    )
  );

-- tailored_resumes (company chain + base_resume ownership; optional job same company)
CREATE POLICY tailored_resumes_select_own ON public.tailored_resumes
  FOR SELECT USING (
    EXISTS (
      SELECT 1
      FROM public.companies co
      JOIN public.campaigns ca ON ca.id = co.campaign_id
      WHERE co.id = tailored_resumes.company_id AND ca.user_id = auth.uid()
    )
    AND EXISTS (
      SELECT 1 FROM public.base_resumes br
      WHERE br.id = tailored_resumes.base_resume_id AND br.user_id = auth.uid()
    )
    AND (
      tailored_resumes.job_id IS NULL
      OR EXISTS (
        SELECT 1 FROM public.jobs j
        WHERE j.id = tailored_resumes.job_id AND j.company_id = tailored_resumes.company_id
      )
    )
  );

CREATE POLICY tailored_resumes_insert_own ON public.tailored_resumes
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1
      FROM public.companies co
      JOIN public.campaigns ca ON ca.id = co.campaign_id
      WHERE co.id = tailored_resumes.company_id AND ca.user_id = auth.uid()
    )
    AND EXISTS (
      SELECT 1 FROM public.base_resumes br
      WHERE br.id = tailored_resumes.base_resume_id AND br.user_id = auth.uid()
    )
    AND (
      tailored_resumes.job_id IS NULL
      OR EXISTS (
        SELECT 1 FROM public.jobs j
        WHERE j.id = tailored_resumes.job_id AND j.company_id = tailored_resumes.company_id
      )
    )
  );

CREATE POLICY tailored_resumes_update_own ON public.tailored_resumes
  FOR UPDATE USING (
    EXISTS (
      SELECT 1
      FROM public.companies co
      JOIN public.campaigns ca ON ca.id = co.campaign_id
      WHERE co.id = tailored_resumes.company_id AND ca.user_id = auth.uid()
    )
    AND EXISTS (
      SELECT 1 FROM public.base_resumes br
      WHERE br.id = tailored_resumes.base_resume_id AND br.user_id = auth.uid()
    )
    AND (
      tailored_resumes.job_id IS NULL
      OR EXISTS (
        SELECT 1 FROM public.jobs j
        WHERE j.id = tailored_resumes.job_id AND j.company_id = tailored_resumes.company_id
      )
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1
      FROM public.companies co
      JOIN public.campaigns ca ON ca.id = co.campaign_id
      WHERE co.id = tailored_resumes.company_id AND ca.user_id = auth.uid()
    )
    AND EXISTS (
      SELECT 1 FROM public.base_resumes br
      WHERE br.id = tailored_resumes.base_resume_id AND br.user_id = auth.uid()
    )
    AND (
      tailored_resumes.job_id IS NULL
      OR EXISTS (
        SELECT 1 FROM public.jobs j
        WHERE j.id = tailored_resumes.job_id AND j.company_id = tailored_resumes.company_id
      )
    )
  );

CREATE POLICY tailored_resumes_delete_own ON public.tailored_resumes
  FOR DELETE USING (
    EXISTS (
      SELECT 1
      FROM public.companies co
      JOIN public.campaigns ca ON ca.id = co.campaign_id
      WHERE co.id = tailored_resumes.company_id AND ca.user_id = auth.uid()
    )
    AND EXISTS (
      SELECT 1 FROM public.base_resumes br
      WHERE br.id = tailored_resumes.base_resume_id AND br.user_id = auth.uid()
    )
    AND (
      tailored_resumes.job_id IS NULL
      OR EXISTS (
        SELECT 1 FROM public.jobs j
        WHERE j.id = tailored_resumes.job_id AND j.company_id = tailored_resumes.company_id
      )
    )
  );

-- connections (via company -> campaign)
CREATE POLICY connections_select_own ON public.connections
  FOR SELECT USING (
    EXISTS (
      SELECT 1
      FROM public.companies co
      JOIN public.campaigns ca ON ca.id = co.campaign_id
      WHERE co.id = connections.company_id AND ca.user_id = auth.uid()
    )
    AND (
      connections.job_id IS NULL
      OR EXISTS (
        SELECT 1 FROM public.jobs j
        WHERE j.id = connections.job_id AND j.company_id = connections.company_id
      )
    )
  );

CREATE POLICY connections_insert_own ON public.connections
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1
      FROM public.companies co
      JOIN public.campaigns ca ON ca.id = co.campaign_id
      WHERE co.id = connections.company_id AND ca.user_id = auth.uid()
    )
    AND (
      connections.job_id IS NULL
      OR EXISTS (
        SELECT 1 FROM public.jobs j
        WHERE j.id = connections.job_id AND j.company_id = connections.company_id
      )
    )
  );

CREATE POLICY connections_update_own ON public.connections
  FOR UPDATE USING (
    EXISTS (
      SELECT 1
      FROM public.companies co
      JOIN public.campaigns ca ON ca.id = co.campaign_id
      WHERE co.id = connections.company_id AND ca.user_id = auth.uid()
    )
    AND (
      connections.job_id IS NULL
      OR EXISTS (
        SELECT 1 FROM public.jobs j
        WHERE j.id = connections.job_id AND j.company_id = connections.company_id
      )
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1
      FROM public.companies co
      JOIN public.campaigns ca ON ca.id = co.campaign_id
      WHERE co.id = connections.company_id AND ca.user_id = auth.uid()
    )
    AND (
      connections.job_id IS NULL
      OR EXISTS (
        SELECT 1 FROM public.jobs j
        WHERE j.id = connections.job_id AND j.company_id = connections.company_id
      )
    )
  );

CREATE POLICY connections_delete_own ON public.connections
  FOR DELETE USING (
    EXISTS (
      SELECT 1
      FROM public.companies co
      JOIN public.campaigns ca ON ca.id = co.campaign_id
      WHERE co.id = connections.company_id AND ca.user_id = auth.uid()
    )
    AND (
      connections.job_id IS NULL
      OR EXISTS (
        SELECT 1 FROM public.jobs j
        WHERE j.id = connections.job_id AND j.company_id = connections.company_id
      )
    )
  );

-- messages (via connection -> company -> campaign; optional template owned by user)
CREATE POLICY messages_select_own ON public.messages
  FOR SELECT USING (
    EXISTS (
      SELECT 1
      FROM public.connections cn
      JOIN public.companies co ON co.id = cn.company_id
      JOIN public.campaigns ca ON ca.id = co.campaign_id
      WHERE cn.id = messages.connection_id AND ca.user_id = auth.uid()
    )
    AND (
      messages.template_id IS NULL
      OR EXISTS (
        SELECT 1 FROM public.message_templates mt
        WHERE mt.id = messages.template_id AND mt.user_id = auth.uid()
      )
    )
  );

CREATE POLICY messages_insert_own ON public.messages
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1
      FROM public.connections cn
      JOIN public.companies co ON co.id = cn.company_id
      JOIN public.campaigns ca ON ca.id = co.campaign_id
      WHERE cn.id = messages.connection_id AND ca.user_id = auth.uid()
    )
    AND (
      messages.template_id IS NULL
      OR EXISTS (
        SELECT 1 FROM public.message_templates mt
        WHERE mt.id = messages.template_id AND mt.user_id = auth.uid()
      )
    )
  );

CREATE POLICY messages_update_own ON public.messages
  FOR UPDATE USING (
    EXISTS (
      SELECT 1
      FROM public.connections cn
      JOIN public.companies co ON co.id = cn.company_id
      JOIN public.campaigns ca ON ca.id = co.campaign_id
      WHERE cn.id = messages.connection_id AND ca.user_id = auth.uid()
    )
    AND (
      messages.template_id IS NULL
      OR EXISTS (
        SELECT 1 FROM public.message_templates mt
        WHERE mt.id = messages.template_id AND mt.user_id = auth.uid()
      )
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1
      FROM public.connections cn
      JOIN public.companies co ON co.id = cn.company_id
      JOIN public.campaigns ca ON ca.id = co.campaign_id
      WHERE cn.id = messages.connection_id AND ca.user_id = auth.uid()
    )
    AND (
      messages.template_id IS NULL
      OR EXISTS (
        SELECT 1 FROM public.message_templates mt
        WHERE mt.id = messages.template_id AND mt.user_id = auth.uid()
      )
    )
  );

CREATE POLICY messages_delete_own ON public.messages
  FOR DELETE USING (
    EXISTS (
      SELECT 1
      FROM public.connections cn
      JOIN public.companies co ON co.id = cn.company_id
      JOIN public.campaigns ca ON ca.id = co.campaign_id
      WHERE cn.id = messages.connection_id AND ca.user_id = auth.uid()
    )
    AND (
      messages.template_id IS NULL
      OR EXISTS (
        SELECT 1 FROM public.message_templates mt
        WHERE mt.id = messages.template_id AND mt.user_id = auth.uid()
      )
    )
  );

-- follow_ups (message + connection same ownership chain; template optional)
CREATE POLICY follow_ups_select_own ON public.follow_ups
  FOR SELECT USING (
    EXISTS (
      SELECT 1
      FROM public.messages m
      JOIN public.connections cn ON cn.id = m.connection_id
      JOIN public.companies co ON co.id = cn.company_id
      JOIN public.campaigns ca ON ca.id = co.campaign_id
      WHERE m.id = follow_ups.message_id AND ca.user_id = auth.uid()
    )
    AND EXISTS (
      SELECT 1
      FROM public.connections cn2
      JOIN public.companies co2 ON co2.id = cn2.company_id
      JOIN public.campaigns ca2 ON ca2.id = co2.campaign_id
      WHERE cn2.id = follow_ups.connection_id AND ca2.user_id = auth.uid()
    )
    AND follow_ups.connection_id = (
      SELECT m2.connection_id FROM public.messages m2 WHERE m2.id = follow_ups.message_id
    )
    AND (
      follow_ups.template_id IS NULL
      OR EXISTS (
        SELECT 1 FROM public.message_templates mt
        WHERE mt.id = follow_ups.template_id AND mt.user_id = auth.uid()
      )
    )
  );

CREATE POLICY follow_ups_insert_own ON public.follow_ups
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1
      FROM public.messages m
      JOIN public.connections cn ON cn.id = m.connection_id
      JOIN public.companies co ON co.id = cn.company_id
      JOIN public.campaigns ca ON ca.id = co.campaign_id
      WHERE m.id = follow_ups.message_id AND ca.user_id = auth.uid()
    )
    AND EXISTS (
      SELECT 1
      FROM public.connections cn2
      JOIN public.companies co2 ON co2.id = cn2.company_id
      JOIN public.campaigns ca2 ON ca2.id = co2.campaign_id
      WHERE cn2.id = follow_ups.connection_id AND ca2.user_id = auth.uid()
    )
    AND follow_ups.connection_id = (
      SELECT m2.connection_id FROM public.messages m2 WHERE m2.id = follow_ups.message_id
    )
    AND (
      follow_ups.template_id IS NULL
      OR EXISTS (
        SELECT 1 FROM public.message_templates mt
        WHERE mt.id = follow_ups.template_id AND mt.user_id = auth.uid()
      )
    )
  );

CREATE POLICY follow_ups_update_own ON public.follow_ups
  FOR UPDATE USING (
    EXISTS (
      SELECT 1
      FROM public.messages m
      JOIN public.connections cn ON cn.id = m.connection_id
      JOIN public.companies co ON co.id = cn.company_id
      JOIN public.campaigns ca ON ca.id = co.campaign_id
      WHERE m.id = follow_ups.message_id AND ca.user_id = auth.uid()
    )
    AND EXISTS (
      SELECT 1
      FROM public.connections cn2
      JOIN public.companies co2 ON co2.id = cn2.company_id
      JOIN public.campaigns ca2 ON ca2.id = co2.campaign_id
      WHERE cn2.id = follow_ups.connection_id AND ca2.user_id = auth.uid()
    )
    AND follow_ups.connection_id = (
      SELECT m2.connection_id FROM public.messages m2 WHERE m2.id = follow_ups.message_id
    )
    AND (
      follow_ups.template_id IS NULL
      OR EXISTS (
        SELECT 1 FROM public.message_templates mt
        WHERE mt.id = follow_ups.template_id AND mt.user_id = auth.uid()
      )
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1
      FROM public.messages m
      JOIN public.connections cn ON cn.id = m.connection_id
      JOIN public.companies co ON co.id = cn.company_id
      JOIN public.campaigns ca ON ca.id = co.campaign_id
      WHERE m.id = follow_ups.message_id AND ca.user_id = auth.uid()
    )
    AND EXISTS (
      SELECT 1
      FROM public.connections cn2
      JOIN public.companies co2 ON co2.id = cn2.company_id
      JOIN public.campaigns ca2 ON ca2.id = co2.campaign_id
      WHERE cn2.id = follow_ups.connection_id AND ca2.user_id = auth.uid()
    )
    AND follow_ups.connection_id = (
      SELECT m2.connection_id FROM public.messages m2 WHERE m2.id = follow_ups.message_id
    )
    AND (
      follow_ups.template_id IS NULL
      OR EXISTS (
        SELECT 1 FROM public.message_templates mt
        WHERE mt.id = follow_ups.template_id AND mt.user_id = auth.uid()
      )
    )
  );

CREATE POLICY follow_ups_delete_own ON public.follow_ups
  FOR DELETE USING (
    EXISTS (
      SELECT 1
      FROM public.messages m
      JOIN public.connections cn ON cn.id = m.connection_id
      JOIN public.companies co ON co.id = cn.company_id
      JOIN public.campaigns ca ON ca.id = co.campaign_id
      WHERE m.id = follow_ups.message_id AND ca.user_id = auth.uid()
    )
    AND EXISTS (
      SELECT 1
      FROM public.connections cn2
      JOIN public.companies co2 ON co2.id = cn2.company_id
      JOIN public.campaigns ca2 ON ca2.id = co2.campaign_id
      WHERE cn2.id = follow_ups.connection_id AND ca2.user_id = auth.uid()
    )
    AND follow_ups.connection_id = (
      SELECT m2.connection_id FROM public.messages m2 WHERE m2.id = follow_ups.message_id
    )
    AND (
      follow_ups.template_id IS NULL
      OR EXISTS (
        SELECT 1 FROM public.message_templates mt
        WHERE mt.id = follow_ups.template_id AND mt.user_id = auth.uid()
      )
    )
  );

-- daily_stats
CREATE POLICY daily_stats_select_own ON public.daily_stats FOR SELECT USING (user_id = auth.uid());
CREATE POLICY daily_stats_insert_own ON public.daily_stats FOR INSERT WITH CHECK (user_id = auth.uid());
CREATE POLICY daily_stats_update_own ON public.daily_stats FOR UPDATE USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());
CREATE POLICY daily_stats_delete_own ON public.daily_stats FOR DELETE USING (user_id = auth.uid());

-- agent_sessions
CREATE POLICY agent_sessions_select_own ON public.agent_sessions FOR SELECT USING (user_id = auth.uid());
CREATE POLICY agent_sessions_insert_own ON public.agent_sessions FOR INSERT WITH CHECK (user_id = auth.uid());
CREATE POLICY agent_sessions_update_own ON public.agent_sessions FOR UPDATE USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());
CREATE POLICY agent_sessions_delete_own ON public.agent_sessions FOR DELETE USING (user_id = auth.uid());

-- tasks
CREATE POLICY tasks_select_own ON public.tasks
  FOR SELECT USING (
    user_id = auth.uid()
    AND (
      tasks.campaign_id IS NULL
      OR EXISTS (
        SELECT 1 FROM public.campaigns c
        WHERE c.id = tasks.campaign_id AND c.user_id = auth.uid()
      )
    )
  );

CREATE POLICY tasks_insert_own ON public.tasks
  FOR INSERT WITH CHECK (
    user_id = auth.uid()
    AND (
      tasks.campaign_id IS NULL
      OR EXISTS (
        SELECT 1 FROM public.campaigns c
        WHERE c.id = tasks.campaign_id AND c.user_id = auth.uid()
      )
    )
  );

CREATE POLICY tasks_update_own ON public.tasks
  FOR UPDATE USING (
    user_id = auth.uid()
    AND (
      tasks.campaign_id IS NULL
      OR EXISTS (
        SELECT 1 FROM public.campaigns c
        WHERE c.id = tasks.campaign_id AND c.user_id = auth.uid()
      )
    )
  )
  WITH CHECK (
    user_id = auth.uid()
    AND (
      tasks.campaign_id IS NULL
      OR EXISTS (
        SELECT 1 FROM public.campaigns c
        WHERE c.id = tasks.campaign_id AND c.user_id = auth.uid()
      )
    )
  );

CREATE POLICY tasks_delete_own ON public.tasks
  FOR DELETE USING (
    user_id = auth.uid()
    AND (
      tasks.campaign_id IS NULL
      OR EXISTS (
        SELECT 1 FROM public.campaigns c
        WHERE c.id = tasks.campaign_id AND c.user_id = auth.uid()
      )
    )
  );

-- ---------------------------------------------------------------------------
-- Realtime
-- ---------------------------------------------------------------------------

ALTER PUBLICATION supabase_realtime ADD TABLE public.tasks;
