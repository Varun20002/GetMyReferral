export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  public: {
    Tables: {
      agent_sessions: {
        Row: {
          created_at: string
          id: string
          last_heartbeat: string | null
          safety_metrics: Json | null
          status: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          last_heartbeat?: string | null
          safety_metrics?: Json | null
          status?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          last_heartbeat?: string | null
          safety_metrics?: Json | null
          status?: string
          user_id?: string
        }
        Relationships: []
      }
      api_keys: {
        Row: {
          created_at: string
          encrypted_key: string
          id: string
          iv: string
          provider: string
          user_id: string
        }
        Insert: {
          created_at?: string
          encrypted_key: string
          id?: string
          iv: string
          provider: string
          user_id: string
        }
        Update: {
          created_at?: string
          encrypted_key?: string
          id?: string
          iv?: string
          provider?: string
          user_id?: string
        }
        Relationships: []
      }
      base_resumes: {
        Row: {
          compiled_pdf_url: string | null
          created_at: string
          id: string
          is_default: boolean
          latex_source: string
          name: string
          user_id: string
        }
        Insert: {
          compiled_pdf_url?: string | null
          created_at?: string
          id?: string
          is_default?: boolean
          latex_source: string
          name: string
          user_id: string
        }
        Update: {
          compiled_pdf_url?: string | null
          created_at?: string
          id?: string
          is_default?: boolean
          latex_source?: string
          name?: string
          user_id?: string
        }
        Relationships: []
      }
      campaigns: {
        Row: {
          completed_at: string | null
          created_at: string
          id: string
          name: string
          search_params: Json
          started_at: string | null
          status: string
          user_id: string
        }
        Insert: {
          completed_at?: string | null
          created_at?: string
          id?: string
          name: string
          search_params?: Json
          started_at?: string | null
          status?: string
          user_id: string
        }
        Update: {
          completed_at?: string | null
          created_at?: string
          id?: string
          name?: string
          search_params?: Json
          started_at?: string | null
          status?: string
          user_id?: string
        }
        Relationships: []
      }
      companies: {
        Row: {
          campaign_id: string
          connections_accepted: number
          connections_sent: number
          created_at: string
          follow_ups_sent: number
          id: string
          jobs_count: number
          kanban_stage: string
          last_activity_at: string | null
          messages_sent: number
          name: string
          responses_received: number
          slug: string
        }
        Insert: {
          campaign_id: string
          connections_accepted?: number
          connections_sent?: number
          created_at?: string
          follow_ups_sent?: number
          id?: string
          jobs_count?: number
          kanban_stage?: string
          last_activity_at?: string | null
          messages_sent?: number
          name: string
          responses_received?: number
          slug: string
        }
        Update: {
          campaign_id?: string
          connections_accepted?: number
          connections_sent?: number
          created_at?: string
          follow_ups_sent?: number
          id?: string
          jobs_count?: number
          kanban_stage?: string
          last_activity_at?: string | null
          messages_sent?: number
          name?: string
          responses_received?: number
          slug?: string
        }
        Relationships: [
          {
            foreignKeyName: "companies_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "campaigns"
            referencedColumns: ["id"]
          },
        ]
      }
      connections: {
        Row: {
          accepted_at: string | null
          company_id: string
          created_at: string
          degree: string
          id: string
          job_id: string | null
          person_name: string
          profile_url: string
          request_sent_at: string | null
          role_title: string
          status: string
        }
        Insert: {
          accepted_at?: string | null
          company_id: string
          created_at?: string
          degree?: string
          id?: string
          job_id?: string | null
          person_name: string
          profile_url: string
          request_sent_at?: string | null
          role_title?: string
          status?: string
        }
        Update: {
          accepted_at?: string | null
          company_id?: string
          created_at?: string
          degree?: string
          id?: string
          job_id?: string | null
          person_name?: string
          profile_url?: string
          request_sent_at?: string | null
          role_title?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "connections_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "connections_job_id_fkey"
            columns: ["job_id"]
            isOneToOne: false
            referencedRelation: "jobs"
            referencedColumns: ["id"]
          },
        ]
      }
      daily_stats: {
        Row: {
          connections_sent: number
          follow_ups_sent: number
          id: string
          jobs_scanned: number
          messages_sent: number
          profile_views: number
          stat_date: string
          user_id: string
        }
        Insert: {
          connections_sent?: number
          follow_ups_sent?: number
          id?: string
          jobs_scanned?: number
          messages_sent?: number
          profile_views?: number
          stat_date: string
          user_id: string
        }
        Update: {
          connections_sent?: number
          follow_ups_sent?: number
          id?: string
          jobs_scanned?: number
          messages_sent?: number
          profile_views?: number
          stat_date?: string
          user_id?: string
        }
        Relationships: []
      }
      follow_ups: {
        Row: {
          connection_id: string
          created_at: string
          id: string
          message_id: string
          scheduled_for: string
          sent_at: string | null
          status: string
          template_id: string | null
        }
        Insert: {
          connection_id: string
          created_at?: string
          id?: string
          message_id: string
          scheduled_for: string
          sent_at?: string | null
          status?: string
          template_id?: string | null
        }
        Update: {
          connection_id?: string
          created_at?: string
          id?: string
          message_id?: string
          scheduled_for?: string
          sent_at?: string | null
          status?: string
          template_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "follow_ups_connection_id_fkey"
            columns: ["connection_id"]
            isOneToOne: false
            referencedRelation: "connections"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "follow_ups_message_id_fkey"
            columns: ["message_id"]
            isOneToOne: false
            referencedRelation: "messages"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "follow_ups_template_id_fkey"
            columns: ["template_id"]
            isOneToOne: false
            referencedRelation: "message_templates"
            referencedColumns: ["id"]
          },
        ]
      }
      jobs: {
        Row: {
          company_id: string
          created_at: string
          experience_text: string
          id: string
          job_type: string
          job_url: string
          qualification_status: string
          raw_jd: Json | null
          rejection_reason: string | null
          title: string
        }
        Insert: {
          company_id: string
          created_at?: string
          experience_text?: string
          id?: string
          job_type?: string
          job_url: string
          qualification_status?: string
          raw_jd?: Json | null
          rejection_reason?: string | null
          title: string
        }
        Update: {
          company_id?: string
          created_at?: string
          experience_text?: string
          id?: string
          job_type?: string
          job_url?: string
          qualification_status?: string
          raw_jd?: Json | null
          rejection_reason?: string | null
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "jobs_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      message_templates: {
        Row: {
          body: string
          created_at: string
          delay_days: number | null
          id: string
          is_active: boolean
          name: string
          sort_order: number
          type: string
          user_id: string
        }
        Insert: {
          body: string
          created_at?: string
          delay_days?: number | null
          id?: string
          is_active?: boolean
          name: string
          sort_order?: number
          type: string
          user_id: string
        }
        Update: {
          body?: string
          created_at?: string
          delay_days?: number | null
          id?: string
          is_active?: boolean
          name?: string
          sort_order?: number
          type?: string
          user_id?: string
        }
        Relationships: []
      }
      messages: {
        Row: {
          connection_id: string
          created_at: string
          id: string
          message_text: string
          resume_link: string | null
          sent_at: string | null
          status: string
          template_id: string | null
          type: string
          verified_at: string | null
        }
        Insert: {
          connection_id: string
          created_at?: string
          id?: string
          message_text: string
          resume_link?: string | null
          sent_at?: string | null
          status?: string
          template_id?: string | null
          type?: string
          verified_at?: string | null
        }
        Update: {
          connection_id?: string
          created_at?: string
          id?: string
          message_text?: string
          resume_link?: string | null
          sent_at?: string | null
          status?: string
          template_id?: string | null
          type?: string
          verified_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "messages_connection_id_fkey"
            columns: ["connection_id"]
            isOneToOne: false
            referencedRelation: "connections"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "messages_template_id_fkey"
            columns: ["template_id"]
            isOneToOne: false
            referencedRelation: "message_templates"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          agent_ramp_speed: string
          connection_target_role: string
          created_at: string
          daily_connection_limit: number
          daily_message_limit: number
          experience_level: string
          full_name: string | null
          location: string
          max_experience_years: number
          onboarding_completed: boolean
          target_roles: string[]
          title_fail_keywords: string[]
          title_pass_keywords: string[]
          updated_at: string
          user_id: string
          work_type: string
        }
        Insert: {
          agent_ramp_speed?: string
          connection_target_role?: string
          created_at?: string
          daily_connection_limit?: number
          daily_message_limit?: number
          experience_level?: string
          full_name?: string | null
          location?: string
          max_experience_years?: number
          onboarding_completed?: boolean
          target_roles?: string[]
          title_fail_keywords?: string[]
          title_pass_keywords?: string[]
          updated_at?: string
          user_id: string
          work_type?: string
        }
        Update: {
          agent_ramp_speed?: string
          connection_target_role?: string
          created_at?: string
          daily_connection_limit?: number
          daily_message_limit?: number
          experience_level?: string
          full_name?: string | null
          location?: string
          max_experience_years?: number
          onboarding_completed?: boolean
          target_roles?: string[]
          title_fail_keywords?: string[]
          title_pass_keywords?: string[]
          updated_at?: string
          user_id?: string
          work_type?: string
        }
        Relationships: []
      }
      tailored_resumes: {
        Row: {
          base_resume_id: string
          changes_summary: Json | null
          company_id: string
          compiled_pdf_url: string | null
          created_at: string
          id: string
          job_id: string | null
          latex_source: string
          shareable_link: string | null
        }
        Insert: {
          base_resume_id: string
          changes_summary?: Json | null
          company_id: string
          compiled_pdf_url?: string | null
          created_at?: string
          id?: string
          job_id?: string | null
          latex_source: string
          shareable_link?: string | null
        }
        Update: {
          base_resume_id?: string
          changes_summary?: Json | null
          company_id?: string
          compiled_pdf_url?: string | null
          created_at?: string
          id?: string
          job_id?: string | null
          latex_source?: string
          shareable_link?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "tailored_resumes_base_resume_id_fkey"
            columns: ["base_resume_id"]
            isOneToOne: false
            referencedRelation: "base_resumes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tailored_resumes_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tailored_resumes_job_id_fkey"
            columns: ["job_id"]
            isOneToOne: false
            referencedRelation: "jobs"
            referencedColumns: ["id"]
          },
        ]
      }
      tasks: {
        Row: {
          campaign_id: string | null
          created_at: string
          id: string
          params: Json
          status: string
          type: string
          user_id: string
        }
        Insert: {
          campaign_id?: string | null
          created_at?: string
          id?: string
          params?: Json
          status?: string
          type: string
          user_id: string
        }
        Update: {
          campaign_id?: string | null
          created_at?: string
          id?: string
          params?: Json
          status?: string
          type?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "tasks_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "campaigns"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      [_ in never]: never
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DefaultSchema = Database[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof Database },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof Database
  }
    ? keyof (Database[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        Database[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof Database
}
  ? (Database[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      Database[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof Database },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof Database
  }
    ? keyof Database[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof Database
}
  ? Database[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof Database },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof Database
  }
    ? keyof Database[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof Database
}
  ? Database[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never
