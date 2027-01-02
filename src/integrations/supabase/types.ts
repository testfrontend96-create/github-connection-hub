export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.18"
  }
  public: {
    Tables: {
      activity_log: {
        Row: {
          action: string
          actor: string | null
          actor_email: string | null
          after: Json | null
          before: Json | null
          created_at: string
          id: string
          kind: string | null
          slug: string | null
        }
        ComputedFields: never
        Insert: {
          action: string
          actor?: string | null
          actor_email?: string | null
          after?: Json | null
          before?: Json | null
          created_at?: string
          id?: string
          kind?: string | null
          slug?: string | null
        }
        Update: {
          action?: string
          actor?: string | null
          actor_email?: string | null
          after?: Json | null
          before?: Json | null
          created_at?: string
          id?: string
          kind?: string | null
          slug?: string | null
        }
        Relationships: []
      }
      admin_emails: {
        Row: {
          added_by: string | null
          email: string
          enabled: boolean
          role: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          added_by?: string | null
          email: string
          enabled?: boolean
          role?: string
          updated_at?: string
        }
        Update: {
          added_by?: string | null
          email?: string
          enabled?: boolean
          role?: string
          updated_at?: string
        }
        Relationships: []
      }
      admin_requests: {
        Row: {
          created_at: string
          email: string
          name: string | null
          status: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          name?: string | null
          status?: string
          user_id: string
        }
        Update: {
          created_at?: string
          email?: string
          name?: string | null
          status?: string
          user_id?: string
        }
        Relationships: []
      }
      basic_page_durations: {
        Row: {
          day: string
          kind: string
          samples: number
          seconds: number
          slug: string
          source: string
        }
        ComputedFields: never
        Insert: {
          day: string
          kind: string
          samples?: number
          seconds: number
          slug: string
          source?: string
        }
        Update: {
          day?: string
          kind?: string
          samples?: number
          seconds?: number
          slug?: string
          source?: string
        }
        Relationships: []
      }
      basic_page_referrers: {
        Row: {
          day: string
          referrer: string
          source: string
          views: number
        }
        ComputedFields: never
        Insert: {
          day: string
          referrer: string
          source: string
          views?: number
        }
        Update: {
          day?: string
          referrer?: string
          source?: string
          views?: number
        }
        Relationships: []
      }
      basic_page_totals: {
        Row: {
          day: string
          hourly: NonNullable<Json>
          kind: string
          slug: string
          source: string
          views: number
        }
        ComputedFields: never
        Insert: {
          day: string
          hourly?: NonNullable<Json>
          kind: string
          slug: string
          source?: string
          views?: number
        }
        Update: {
          day?: string
          hourly?: NonNullable<Json>
          kind?: string
          slug?: string
          source?: string
          views?: number
        }
        Relationships: []
      }
      content_items: {
        Row: {
          data: NonNullable<Json>
          deleted: boolean
          kind: string
          slug: string
          sort: number | null
          updated_at: string
          updated_by: string | null
          visible: boolean
        }
        ComputedFields: never
        Insert: {
          data?: NonNullable<Json>
          deleted?: boolean
          kind: string
          slug: string
          sort?: number | null
          updated_at?: string
          updated_by?: string | null
          visible?: boolean
        }
        Update: {
          data?: NonNullable<Json>
          deleted?: boolean
          kind?: string
          slug?: string
          sort?: number | null
          updated_at?: string
          updated_by?: string | null
          visible?: boolean
        }
        Relationships: []
      }
      faq_openings: {
        Row: {
          opened_at: string
          page: string
          question: string
          visit: string
        }
        ComputedFields: never
        Insert: {
          opened_at?: string
          page: string
          question: string
          visit: string
        }
        Update: {
          opened_at?: string
          page?: string
          question?: string
          visit?: string
        }
        Relationships: []
      }
      home_features: {
        Row: {
          item_kind: string | null
          item_slug: string | null
          mode: string
          slot: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          item_kind?: string | null
          item_slug?: string | null
          mode?: string
          slot: string
          updated_at?: string
        }
        Update: {
          item_kind?: string | null
          item_slug?: string | null
          mode?: string
          slot?: string
          updated_at?: string
        }
        Relationships: []
      }
      hub_daily_views: {
        Row: {
          day: string
          kind: string
          slug: string
          views: number
        }
        ComputedFields: never
        Insert: {
          day?: string
          kind: string
          slug: string
          views?: number
        }
        Update: {
          day?: string
          kind?: string
          slug?: string
          views?: number
        }
        Relationships: []
      }
      hub_link_openings: {
        Row: {
          day: string
          destination: string
          last_open: string
          opens: number
          title: string
        }
        ComputedFields: never
        Insert: {
          day: string
          destination: string
          last_open?: string
          opens?: number
          title: string
        }
        Update: {
          day?: string
          destination?: string
          last_open?: string
          opens?: number
          title?: string
        }
        Relationships: []
      }
      hub_rankable_pages: {
        Row: {
          kind: string
          slug: string
        }
        ComputedFields: never
        Insert: {
          kind: string
          slug: string
        }
        Update: {
          kind?: string
          slug?: string
        }
        Relationships: []
      }
      hub_visitor_days: {
        Row: {
          day: string
          section: string
          source: string
          token: string
        }
        ComputedFields: never
        Insert: {
          day: string
          section: string
          source: string
          token: string
        }
        Update: {
          day?: string
          section?: string
          source?: string
          token?: string
        }
        Relationships: []
      }
      instagram_openings: {
        Row: {
          opened_at: string
          post_id: string
          visit: string
        }
        ComputedFields: never
        Insert: {
          opened_at?: string
          post_id: string
          visit: string
        }
        Update: {
          opened_at?: string
          post_id?: string
          visit?: string
        }
        Relationships: []
      }
      page_performance_runs: {
        Row: {
          created_at: string
          id: string
          metrics: NonNullable<Json>
          url: string
          width: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          metrics: NonNullable<Json>
          url: string
          width: number
        }
        Update: {
          created_at?: string
          id?: string
          metrics?: NonNullable<Json>
          url?: string
          width?: number
        }
        Relationships: []
      }
      page_time: {
        Row: {
          id: number
          interacted: boolean
          kind: string
          original_source: string | null
          recorded_at: string
          referrer: string
          seconds: number
          slug: string
          source: string
          visit: string
        }
        ComputedFields: never
        Insert: {
          id?: never
          interacted?: boolean
          kind: string
          original_source?: string | null
          recorded_at?: string
          referrer?: string
          seconds: number
          slug: string
          source?: string
          visit: string
        }
        Update: {
          id?: never
          interacted?: boolean
          kind?: string
          original_source?: string | null
          recorded_at?: string
          referrer?: string
          seconds?: number
          slug?: string
          source?: string
          visit?: string
        }
        Relationships: []
      }
      page_views: {
        Row: {
          agent: string | null
          bot_reason: string | null
          id: number
          kind: string
          original_source: string | null
          referrer: string
          slug: string
          source: string
          viewed_at: string
          visit: string | null
          visitor: string | null
        }
        ComputedFields: never
        Insert: {
          agent?: string | null
          bot_reason?: string | null
          id?: number
          kind: string
          original_source?: string | null
          referrer?: string
          slug: string
          source?: string
          viewed_at?: string
          visit?: string | null
          visitor?: string | null
        }
        Update: {
          agent?: string | null
          bot_reason?: string | null
          id?: number
          kind?: string
          original_source?: string | null
          referrer?: string
          slug?: string
          source?: string
          viewed_at?: string
          visit?: string | null
          visitor?: string | null
        }
        Relationships: []
      }
      site_settings: {
        Row: {
          key: string
          updated_at: string
          value: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          key: string
          updated_at?: string
          value: NonNullable<Json>
        }
        Update: {
          key?: string
          updated_at?: string
          value?: NonNullable<Json>
        }
        Relationships: []
      }
      site_stats: {
        Row: {
          captured_at: string
          data: NonNullable<Json>
          id: string
          range_end: string
          range_start: string
        }
        ComputedFields: never
        Insert: {
          captured_at?: string
          data: NonNullable<Json>
          id?: string
          range_end: string
          range_start: string
        }
        Update: {
          captured_at?: string
          data?: NonNullable<Json>
          id?: string
          range_end?: string
          range_start?: string
        }
        Relationships: []
      }
      social_openings: {
        Row: {
          opened_at: string
          platform: string
          visit: string
        }
        ComputedFields: never
        Insert: {
          opened_at?: string
          platform: string
          visit: string
        }
        Update: {
          opened_at?: string
          platform?: string
          visit?: string
        }
        Relationships: []
      }
      submissions: {
        Row: {
          created_at: string
          data: NonNullable<Json>
          done: boolean
          id: string
          kind: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          data: NonNullable<Json>
          done?: boolean
          id?: string
          kind: string
        }
        Update: {
          created_at?: string
          data?: NonNullable<Json>
          done?: boolean
          id?: string
          kind?: string
        }
        Relationships: []
      }
      tracking_scripts: {
        Row: {
          container: string
          enabled: boolean
          provider: string
        }
        ComputedFields: never
        Insert: {
          container?: string
          enabled?: boolean
          provider: string
        }
        Update: {
          container?: string
          enabled?: boolean
          provider?: string
        }
        Relationships: []
      }
      traffic_detail_log: {
        Row: {
          accept_language: string | null
          asn: string | null
          bot_reason: string | null
          cf: Json | null
          city: string | null
          claimed_source: string | null
          cores: number | null
          country: string | null
          created_at: string
          dpr: number | null
          headers: Json | null
          host: string | null
          id: number
          ip: string | null
          kind: string | null
          languages: string | null
          memory: number | null
          navigation: string | null
          network: string | null
          path: string | null
          platform: string | null
          referrer: string | null
          region: string | null
          screen: string | null
          seconds: number | null
          slug: string | null
          source: string | null
          tab_id: string | null
          timezone: string | null
          touch: number | null
          user_agent: string | null
          view_id: string | null
          viewport: string | null
          webdriver: boolean | null
        }
        ComputedFields: never
        Insert: {
          accept_language?: string | null
          asn?: string | null
          bot_reason?: string | null
          cf?: Json | null
          city?: string | null
          claimed_source?: string | null
          cores?: number | null
          country?: string | null
          created_at?: string
          dpr?: number | null
          headers?: Json | null
          host?: string | null
          id?: never
          ip?: string | null
          kind?: string | null
          languages?: string | null
          memory?: number | null
          navigation?: string | null
          network?: string | null
          path?: string | null
          platform?: string | null
          referrer?: string | null
          region?: string | null
          screen?: string | null
          seconds?: number | null
          slug?: string | null
          source?: string | null
          tab_id?: string | null
          timezone?: string | null
          touch?: number | null
          user_agent?: string | null
          view_id?: string | null
          viewport?: string | null
          webdriver?: boolean | null
        }
        Update: {
          accept_language?: string | null
          asn?: string | null
          bot_reason?: string | null
          cf?: Json | null
          city?: string | null
          claimed_source?: string | null
          cores?: number | null
          country?: string | null
          created_at?: string
          dpr?: number | null
          headers?: Json | null
          host?: string | null
          id?: never
          ip?: string | null
          kind?: string | null
          languages?: string | null
          memory?: number | null
          navigation?: string | null
          network?: string | null
          path?: string | null
          platform?: string | null
          referrer?: string | null
          region?: string | null
          screen?: string | null
          seconds?: number | null
          slug?: string | null
          source?: string | null
          tab_id?: string | null
          timezone?: string | null
          touch?: number | null
          user_agent?: string | null
          view_id?: string | null
          viewport?: string | null
          webdriver?: boolean | null
        }
        Relationships: []
      }
      traffic_detail_settings: {
        Row: {
          active_until: string | null
          id: boolean
          started_at: string | null
          started_by: string | null
        }
        ComputedFields: never
        Insert: {
          active_until?: string | null
          id?: boolean
          started_at?: string | null
          started_by?: string | null
        }
        Update: {
          active_until?: string | null
          id?: boolean
          started_at?: string | null
          started_by?: string | null
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      can_view_analytics: { Args: Record<PropertyKey, never>; Returns: boolean }
      classify_bot_views: { Args: Record<PropertyKey, never>; Returns: number }
      classify_bot_views_internal: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      clear_traffic_detail: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      count_basic_page_time: {
        Args: {
          _kind: string
          _seconds: number
          _slug: string
          _source?: string
        }
        Returns: undefined
      }
      count_basic_page_view: {
        Args: {
          _kind: string
          _referrer?: string
          _slug: string
          _source?: string
        }
        Returns: undefined
      }
      decline_admin_request: {
        Args: { target_user: string }
        Returns: undefined
      }
      effective_team_role: { Args: { _email: string }; Returns: string }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      hub_activity_analytics: { Args: { _days?: number }; Returns: Json }
      hub_analytics: { Args: { _days?: number }; Returns: Json }
      hub_analytics_sources: {
        Args: { _days?: number; _source?: string }
        Returns: Json
      }
      hub_basic_analytics: { Args: { _days?: number }; Returns: Json }
      hub_content_median_usage: {
        Args: { _kind: string }
        Returns: {
          median_seconds: number
          slug: string
          views: number
        }[]
      }
      hub_content_usage: {
        Args: { _kind: string }
        Returns: {
          avg_seconds: number
          slug: string
          views: number
        }[]
      }
      hub_page_content: { Args: { _light?: boolean }; Returns: Json }
      hub_ranking_views: { Args: Record<PropertyKey, never>; Returns: Json }
      hub_traffic_stats: {
        Args: { _days?: number; _source?: string }
        Returns: Json
      }
      hub_visitor_stats: {
        Args: { _days?: number; _source?: string }
        Returns: Json
      }
      instagram_open_stats: {
        Args: Record<PropertyKey, never>
        Returns: {
          opens: number
          post_id: string
        }[]
      }
      is_admin: { Args: Record<PropertyKey, never>; Returns: boolean }
      is_owner: { Args: Record<PropertyKey, never>; Returns: boolean }
      is_owner_email: { Args: { _email: string }; Returns: boolean }
      is_staff: { Args: Record<PropertyKey, never>; Returns: boolean }
      is_team_admin: { Args: Record<PropertyKey, never>; Returns: boolean }
      list_admins: {
        Args: Record<PropertyKey, never>
        Returns: {
          avatar: string
          email: string
          has_access: boolean
          last_sign_in_at: string
          name: string
          source: string
        }[]
      }
      list_team: {
        Args: Record<PropertyKey, never>
        Returns: {
          avatar: string
          email: string
          last_sign_in_at: string
          name: string
          role: string
        }[]
      }
      log_traffic_detail: { Args: { _row: Json }; Returns: undefined }
      log_traffic_detail_time: {
        Args: { _seconds: number; _view: string }
        Returns: undefined
      }
      my_admin_role: { Args: Record<PropertyKey, never>; Returns: string }
      my_team_role: { Args: Record<PropertyKey, never>; Returns: string }
      page_time_stats: {
        Args: { _kind: string }
        Returns: {
          avg_seconds: number
          slug: string
          visits: number
        }[]
      }
      popular_instagram_posts: {
        Args: Record<PropertyKey, never>
        Returns: {
          post_id: string
        }[]
      }
      popular_items: {
        Args: { _kind: string; _limit?: number }
        Returns: {
          slug: string
          views: number
        }[]
      }
      publish_admin_changes: { Args: { changes: Json }; Returns: undefined }
      record_faq_open: {
        Args: {
          _agent: string
          _automated: boolean
          _page: string
          _question: string
          _visit: string
        }
        Returns: undefined
      }
      record_hub_link_open: {
        Args: {
          _agent: string
          _automated: boolean
          _destination: string
          _title: string
        }
        Returns: undefined
      }
      record_hub_view: {
        Args: { _kind: string; _slug: string }
        Returns: undefined
      }
      record_hub_visitor: {
        Args: { _section: string; _source: string; _token: string }
        Returns: undefined
      }
      record_instagram_open: {
        Args: {
          _agent: string
          _automated: boolean
          _post_id: string
          _visit: string
        }
        Returns: undefined
      }
      record_page_view: {
        Args: {
          _agent: string
          _kind: string
          _reason: string
          _referrer: string
          _slug: string
          _source: string
          _visit: string
          _visitor: string
        }
        Returns: string
      }
      record_social_open: {
        Args: {
          _agent: string
          _automated: boolean
          _platform: string
          _visit: string
        }
        Returns: undefined
      }
      request_admin_access: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      set_admin_email_access: {
        Args: { allow_access: boolean; target_email: string }
        Returns: undefined
      }
      set_team_role: {
        Args: { new_role: string; target_email: string }
        Returns: undefined
      }
      set_traffic_detail: { Args: { _hours: number }; Returns: string }
      sync_admin_role: { Args: { _uid: string }; Returns: undefined }
      team_members: {
        Args: Record<PropertyKey, never>
        Returns: {
          avatar: string
          email: string
          last_sign_in_at: string
          name: string
          role: string
        }[]
      }
    }
    Enums: {
      app_role: "admin"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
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
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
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
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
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

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      app_role: ["admin"],
    },
  },
} as const
