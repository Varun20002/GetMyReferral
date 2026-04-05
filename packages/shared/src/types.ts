export type CampaignStatus =
  | 'created'
  | 'phase1_running'
  | 'phase1_complete'
  | 'tailoring'
  | 'phase2_running'
  | 'phase2_complete'
  | 'phase3_running'
  | 'phase3_complete'
  | 'paused'
  | 'failed';

export type KanbanStage =
  | 'qualified'
  | 'resume_tailored'
  | 'connections_sent'
  | 'messaged'
  | 'followed_up'
  | 'responded'
  | 'referral_received';

export type ConnectionStatus =
  | 'pending_acceptance'
  | 'accepted'
  | 'declined'
  | 'skipped'
  | 'failed';

export type MessageType =
  | 'initial'
  | 'follow_up_1'
  | 'follow_up_2'
  | 'follow_up_custom';

export type MessageStatus = 'queued' | 'sent' | 'verified' | 'failed';

export type FollowUpStatus = 'scheduled' | 'sent' | 'skipped' | 'cancelled';

export type MessageTemplateType =
  | 'initial_referral'
  | 'follow_up_day3'
  | 'follow_up_day7'
  | 'follow_up_custom';

export type AgentSessionStatus = 'online' | 'offline' | 'paused' | 'error';

export type QualificationStatus = 'qualified' | 'rejected' | 'pending';

export type JobType = 'full_time' | 'internship' | 'contract' | 'part_time';

export type WorkType = 'full_time' | 'internship' | 'both';

export type ExperienceLevel = '0-1' | '1-2' | '2-3' | '3-5' | '5+';

export interface Profile {
  user_id: string;
  full_name: string;
  target_roles: string[];
  experience_level: ExperienceLevel;
  location: string;
  work_type: WorkType;
  title_pass_keywords: string[];
  title_fail_keywords: string[];
  max_experience_years: number;
  connection_target_role: string;
  onboarding_completed: boolean;
}

export interface Campaign {
  id: string;
  user_id: string;
  name: string;
  status: CampaignStatus;
  search_params: Record<string, unknown>;
  started_at: string | null;
  completed_at: string | null;
  created_at: string;
}

export interface Company {
  id: string;
  campaign_id: string;
  name: string;
  slug: string;
  kanban_stage: KanbanStage;
  jobs_count: number;
  connections_sent: number;
  connections_accepted: number;
  messages_sent: number;
  follow_ups_sent: number;
  responses_received: number;
  last_activity_at: string | null;
  created_at: string;
}

export interface Job {
  id: string;
  company_id: string;
  title: string;
  job_url: string;
  experience_text: string;
  job_type: string;
  qualification_status: QualificationStatus;
  rejection_reason: string | null;
  raw_jd: Record<string, unknown> | null;
  created_at: string;
}

export interface TailoredResume {
  id: string;
  company_id: string;
  job_id: string;
  base_resume_id: string;
  latex_source: string;
  compiled_pdf_url: string | null;
  shareable_link: string | null;
  changes_summary: Record<string, unknown> | null;
  created_at: string;
}

export interface Connection {
  id: string;
  company_id: string;
  job_id: string | null;
  person_name: string;
  profile_url: string;
  role_title: string;
  status: ConnectionStatus;
  degree: string;
  request_sent_at: string | null;
  accepted_at: string | null;
  created_at: string;
}

export interface Message {
  id: string;
  connection_id: string;
  template_id: string | null;
  message_text: string;
  resume_link: string | null;
  type: MessageType;
  status: MessageStatus;
  sent_at: string | null;
  verified_at: string | null;
  created_at: string;
}

export interface FollowUp {
  id: string;
  message_id: string;
  connection_id: string;
  template_id: string | null;
  status: FollowUpStatus;
  scheduled_for: string;
  sent_at: string | null;
  created_at: string;
}

export interface MessageTemplate {
  id: string;
  user_id: string;
  name: string;
  type: MessageTemplateType;
  body: string;
  delay_days: number | null;
  sort_order: number;
  is_active: boolean;
  created_at: string;
}

export interface DailyStats {
  id: string;
  user_id: string;
  stat_date: string;
  connections_sent: number;
  messages_sent: number;
  follow_ups_sent: number;
  profile_views: number;
  jobs_scanned: number;
}

export interface AgentSession {
  id: string;
  user_id: string;
  status: AgentSessionStatus;
  safety_metrics: Record<string, unknown> | null;
  last_heartbeat: string | null;
  created_at: string;
}

export interface BaseResume {
  id: string;
  user_id: string;
  name: string;
  latex_source: string;
  compiled_pdf_url: string | null;
  is_default: boolean;
  created_at: string;
}

export interface ApiKey {
  id: string;
  user_id: string;
  provider: string;
  encrypted_key: string;
  iv: string;
  created_at: string;
}

export interface TaskPayload {
  id: string;
  user_id: string;
  type: 'phase1' | 'phase2' | 'phase3' | 'follow_ups' | 'tailor_resume';
  campaign_id: string;
  params: Record<string, unknown>;
  status: 'pending' | 'running' | 'completed' | 'failed';
  created_at: string;
}

export interface TemplateVariables {
  first_name: string;
  company: string;
  job_title: string;
  job_url: string;
  resume_link: string;
  your_name: string;
}
