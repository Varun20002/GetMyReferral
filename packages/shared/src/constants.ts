export const KANBAN_COLUMNS = [
  { key: 'qualified', label: 'Qualified', color: 'bg-blue-500' },
  { key: 'resume_tailored', label: 'Resume Tailored', color: 'bg-purple-500' },
  { key: 'connections_sent', label: 'Connections Sent', color: 'bg-yellow-500' },
  { key: 'messaged', label: 'Messaged', color: 'bg-orange-500' },
  { key: 'followed_up', label: 'Followed Up', color: 'bg-pink-500' },
  { key: 'responded', label: 'Responded', color: 'bg-green-500' },
  { key: 'referral_received', label: 'Referral Received', color: 'bg-emerald-500' },
] as const;

export const RATE_LIMITS = {
  free: {
    connections_per_day: 15,
    connections_per_week: 80,
    messages_per_day: 40,
    messages_per_week: 250,
    follow_ups_per_day: 20,
    profile_views_per_day: 80,
  },
  premium: {
    connections_per_day: 20,
    connections_per_week: 120,
    messages_per_day: 60,
    messages_per_week: 350,
    follow_ups_per_day: 30,
    profile_views_per_day: 120,
  },
} as const;

export const RAMP_UP_SCHEDULE = [
  { week: 1, connections_per_day: 5, messages_per_day: 10 },
  { week: 2, connections_per_day: 8, messages_per_day: 20 },
  { week: 3, connections_per_day: 12, messages_per_day: 30 },
  { week: 4, connections_per_day: 15, messages_per_day: 40 },
] as const;

export const SAFETY_THRESHOLDS = {
  acceptance_rate_warning: 0.3,
  acceptance_rate_critical: 0.2,
  response_rate_warning: 0.05,
  pending_invitations_max: 400,
  max_daily_increase_percent: 0.15,
} as const;

export const DEFAULT_TITLE_PASS_KEYWORDS = [
  'Product',
  'Analyst',
  'Data',
  'Manager',
  'Associate',
  'Founder',
];

export const DEFAULT_TITLE_FAIL_KEYWORDS = [
  'Senior',
  'Lead',
  'Director',
  'VP',
  'Principal',
  'AVP',
  'Head of',
  'Staff',
];

export const DEFAULT_MAX_EXPERIENCE_YEARS = 3;

export const JITTER = {
  min_ms: 2000,
  max_ms: 5000,
  typing_min_ms: 30,
  typing_max_ms: 120,
} as const;

export const SESSION = {
  min_duration_minutes: 15,
  max_duration_minutes: 45,
  break_min_minutes: 10,
  break_max_minutes: 30,
} as const;

export const CDP_PORTS = [9222, 9223, 9224, 9225, 9226, 9227, 9228, 9229, 9230] as const;

export const AGENT_PROFILE_DIR = '.gmr';
export const BROWSER_PROFILE_DIR = 'browser-profile';
export const AGENT_CONFIG_FILE = 'agent.json';
export const TECTONIC_CACHE_DIR = 'tectonic-cache';

export const DEFAULT_TEMPLATES = {
  initial_referral: `Hey {first_name}, hope you're doing great!

{job_url}

This is a job opening at {company}. I've done each and every role and responsibility mentioned in the JD. Would really appreciate if you could refer me -- here's my resume: {resume_link}

Thanks so much!
- {your_name}`,

  follow_up_day3: `Hi {first_name}, just following up on my earlier message about the {job_title} role at {company}. Would love to connect about a potential referral if you get a chance. No worries if not!`,

  follow_up_day7: `Hey {first_name}, hope your week is going well! Wanted to gently circle back on the {job_title} opening. Happy to share more about my background if helpful. Thanks for your time!`,
} as const;

export const SUPABASE_REALTIME_CHANNEL = 'tasks';
export const POLLING_INTERVAL_MS = 30_000;
export const HEARTBEAT_INTERVAL_MS = 25_000;
