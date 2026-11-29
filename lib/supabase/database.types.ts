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
    PostgrestVersion: "14.1"
  }
  public: {
    Tables: {
      admin_inbox: {
        Row: {
          cleared_at: string | null
          last_seen_at: string | null
          user_id: string
        }
        Insert: {
          cleared_at?: string | null
          last_seen_at?: string | null
          user_id: string
        }
        Update: {
          cleared_at?: string | null
          last_seen_at?: string | null
          user_id?: string
        }
        Relationships: []
      }
      comment_emails: {
        Row: {
          comment_id: string
          created_at: string
          email: string
        }
        Insert: {
          comment_id: string
          created_at?: string
          email: string
        }
        Update: {
          comment_id?: string
          created_at?: string
          email?: string
        }
        Relationships: [
          {
            foreignKeyName: "comment_emails_comment_id_fkey"
            columns: ["comment_id"]
            isOneToOne: true
            referencedRelation: "comments"
            referencedColumns: ["id"]
          },
        ]
      }
      comment_reactions: {
        Row: {
          comment_id: string
          created_at: string
          emoji: string
          visitor_id: string
        }
        Insert: {
          comment_id: string
          created_at?: string
          emoji: string
          visitor_id: string
        }
        Update: {
          comment_id?: string
          created_at?: string
          emoji?: string
          visitor_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "comment_reactions_comment_id_fkey"
            columns: ["comment_id"]
            isOneToOne: false
            referencedRelation: "comments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "comment_reactions_emoji_fkey"
            columns: ["emoji"]
            isOneToOne: false
            referencedRelation: "emoji"
            referencedColumns: ["char"]
          },
        ]
      }
      comments: {
        Row: {
          author_name: string
          content: string
          created_at: string
          id: string
          parent_id: string | null
          poem_id: string
          removed_at: string | null
          visitor_id: string
        }
        Insert: {
          author_name: string
          content: string
          created_at?: string
          id?: string
          parent_id?: string | null
          poem_id: string
          removed_at?: string | null
          visitor_id: string
        }
        Update: {
          author_name?: string
          content?: string
          created_at?: string
          id?: string
          parent_id?: string | null
          poem_id?: string
          removed_at?: string | null
          visitor_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "comments_parent_fkey"
            columns: ["parent_id", "poem_id"]
            isOneToOne: false
            referencedRelation: "comments"
            referencedColumns: ["id", "poem_id"]
          },
          {
            foreignKeyName: "comments_poem_id_fkey"
            columns: ["poem_id"]
            isOneToOne: false
            referencedRelation: "poems"
            referencedColumns: ["id"]
          },
        ]
      }
      email_events: {
        Row: {
          created_at: string
          id: number
          send_id: string
          type: Database["public"]["Enums"]["email_event_type"]
          url: string | null
          user_agent: string | null
        }
        Insert: {
          created_at?: string
          id?: never
          send_id: string
          type: Database["public"]["Enums"]["email_event_type"]
          url?: string | null
          user_agent?: string | null
        }
        Update: {
          created_at?: string
          id?: never
          send_id?: string
          type?: Database["public"]["Enums"]["email_event_type"]
          url?: string | null
          user_agent?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "email_events_send_id_fkey"
            columns: ["send_id"]
            isOneToOne: false
            referencedRelation: "email_send_stats"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "email_events_send_id_fkey"
            columns: ["send_id"]
            isOneToOne: false
            referencedRelation: "email_sends"
            referencedColumns: ["id"]
          },
        ]
      }
      email_logs: {
        Row: {
          id: string
          kind: Database["public"]["Enums"]["email_kind"] | null
          poem_id: string | null
          recipient_count: number
          sent_at: string
          status: Database["public"]["Enums"]["email_log_status"]
          subject: string
        }
        Insert: {
          id?: string
          kind?: Database["public"]["Enums"]["email_kind"] | null
          poem_id?: string | null
          recipient_count?: number
          sent_at?: string
          status?: Database["public"]["Enums"]["email_log_status"]
          subject: string
        }
        Update: {
          id?: string
          kind?: Database["public"]["Enums"]["email_kind"] | null
          poem_id?: string | null
          recipient_count?: number
          sent_at?: string
          status?: Database["public"]["Enums"]["email_log_status"]
          subject?: string
        }
        Relationships: [
          {
            foreignKeyName: "email_logs_poem_id_fkey"
            columns: ["poem_id"]
            isOneToOne: false
            referencedRelation: "poems"
            referencedColumns: ["id"]
          },
        ]
      }
      email_sends: {
        Row: {
          email_log_id: string
          id: string
          recipient: string
          sent_at: string
        }
        Insert: {
          email_log_id: string
          id?: string
          recipient: string
          sent_at?: string
        }
        Update: {
          email_log_id?: string
          id?: string
          recipient?: string
          sent_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "email_sends_email_log_id_fkey"
            columns: ["email_log_id"]
            isOneToOne: false
            referencedRelation: "email_log_stats"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "email_sends_email_log_id_fkey"
            columns: ["email_log_id"]
            isOneToOne: false
            referencedRelation: "email_logs"
            referencedColumns: ["id"]
          },
        ]
      }
      emoji: {
        Row: {
          base: string | null
          category: Database["public"]["Enums"]["emoji_category"]
          char: string
          name: string
          quick: boolean
          sort_order: number
          tags: string[]
          tone: number | null
        }
        Insert: {
          base?: string | null
          category: Database["public"]["Enums"]["emoji_category"]
          char: string
          name: string
          quick?: boolean
          sort_order: number
          tags?: string[]
          tone?: number | null
        }
        Update: {
          base?: string | null
          category?: Database["public"]["Enums"]["emoji_category"]
          char?: string
          name?: string
          quick?: boolean
          sort_order?: number
          tags?: string[]
          tone?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "emoji_base_fkey"
            columns: ["base"]
            isOneToOne: false
            referencedRelation: "emoji"
            referencedColumns: ["char"]
          },
        ]
      }
      likes: {
        Row: {
          created_at: string
          id: string
          poem_id: string
          visitor_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          poem_id: string
          visitor_id: string
        }
        Update: {
          created_at?: string
          id?: string
          poem_id?: string
          visitor_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "likes_poem_id_fkey"
            columns: ["poem_id"]
            isOneToOne: false
            referencedRelation: "poems"
            referencedColumns: ["id"]
          },
        ]
      }
      poems: {
        Row: {
          collection: Database["public"]["Enums"]["poem_collection"]
          content: string
          id: string
          notified_at: string | null
          pinned: boolean
          plain_text: string | null
          published_at: string
          slug: string
          status: Database["public"]["Enums"]["poem_status"]
          subtitle: string | null
          title: string
          updated_at: string
          url: string | null
        }
        Insert: {
          collection?: Database["public"]["Enums"]["poem_collection"]
          content: string
          id?: string
          notified_at?: string | null
          pinned?: boolean
          plain_text?: string | null
          published_at?: string
          slug: string
          status?: Database["public"]["Enums"]["poem_status"]
          subtitle?: string | null
          title: string
          updated_at?: string
          url?: string | null
        }
        Update: {
          collection?: Database["public"]["Enums"]["poem_collection"]
          content?: string
          id?: string
          notified_at?: string | null
          pinned?: boolean
          plain_text?: string | null
          published_at?: string
          slug?: string
          status?: Database["public"]["Enums"]["poem_status"]
          subtitle?: string | null
          title?: string
          updated_at?: string
          url?: string | null
        }
        Relationships: []
      }
      publications: {
        Row: {
          created_at: string
          id: string
          journal: string
          poem_id: string | null
          poem_title: string
          published_on: string
          url: string | null
        }
        Insert: {
          created_at?: string
          id?: string
          journal: string
          poem_id?: string | null
          poem_title: string
          published_on: string
          url?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          journal?: string
          poem_id?: string | null
          poem_title?: string
          published_on?: string
          url?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "publications_poem_id_fkey"
            columns: ["poem_id"]
            isOneToOne: false
            referencedRelation: "poems"
            referencedColumns: ["id"]
          },
        ]
      }
      push_subscriptions: {
        Row: {
          auth: string
          created_at: string
          endpoint: string
          id: string
          p256dh: string
        }
        Insert: {
          auth: string
          created_at?: string
          endpoint: string
          id?: string
          p256dh: string
        }
        Update: {
          auth?: string
          created_at?: string
          endpoint?: string
          id?: string
          p256dh?: string
        }
        Relationships: []
      }
      rate_limits: {
        Row: {
          count: number
          key: string
          reset_at: string
        }
        Insert: {
          count: number
          key: string
          reset_at: string
        }
        Update: {
          count?: number
          key?: string
          reset_at?: string
        }
        Relationships: []
      }
      subscribers: {
        Row: {
          email: string
          id: string
          notify_new_poems: boolean
          status: Database["public"]["Enums"]["subscriber_status"]
          subscribed_at: string
        }
        Insert: {
          email: string
          id?: string
          notify_new_poems?: boolean
          status?: Database["public"]["Enums"]["subscriber_status"]
          subscribed_at?: string
        }
        Update: {
          email?: string
          id?: string
          notify_new_poems?: boolean
          status?: Database["public"]["Enums"]["subscriber_status"]
          subscribed_at?: string
        }
        Relationships: []
      }
    }
    Views: {
      email_log_stats: {
        Row: {
          clicked: number | null
          clicks: number | null
          id: string | null
          kind: Database["public"]["Enums"]["email_kind"] | null
          opened: number | null
          opens: number | null
          recipients: number | null
          sent_at: string | null
          status: Database["public"]["Enums"]["email_log_status"] | null
          subject: string | null
        }
        Relationships: []
      }
      email_send_stats: {
        Row: {
          clicks: number | null
          email_log_id: string | null
          first_opened_at: string | null
          id: string | null
          last_opened_at: string | null
          opens: number | null
          recipient: string | null
          sent_at: string | null
        }
        Relationships: [
          {
            foreignKeyName: "email_sends_email_log_id_fkey"
            columns: ["email_log_id"]
            isOneToOne: false
            referencedRelation: "email_log_stats"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "email_sends_email_log_id_fkey"
            columns: ["email_log_id"]
            isOneToOne: false
            referencedRelation: "email_logs"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Functions: {
      add_comment: {
        Args: {
          p_author_name: string
          p_content: string
          p_email?: string
          p_parent_id?: string
          p_poem_id: string
          p_visitor_id: string
        }
        Returns: {
          author_name: string
          content: string
          created_at: string
          id: string
          parent_id: string | null
          poem_id: string
          removed_at: string | null
          visitor_id: string
        }
        SetofOptions: {
          from: "*"
          to: "comments"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      advance_inbox_marks: {
        Args: { p_cleared?: string; p_last_seen: string }
        Returns: {
          cleared_at: string | null
          last_seen_at: string | null
          user_id: string
        }
        SetofOptions: {
          from: "*"
          to: "admin_inbox"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      check_rate_limit: {
        Args: { p_key: string; p_limit: number; p_window_seconds: number }
        Returns: boolean
      }
      comment_reaction_summary: {
        Args: { p_comment_id: string }
        Returns: Json
      }
      comment_reactions_mine: {
        Args: { p_comment_id: string; p_visitor_id: string }
        Returns: string[]
      }
      is_admin: { Args: never; Returns: boolean }
      poem_comment_reactions: {
        Args: { p_poem_id: string; p_visitor_id: string }
        Returns: {
          comment_id: string
          mine: string[]
          reactions: Json
        }[]
      }
      record_email_event: {
        Args: {
          p_send_id: string
          p_type: Database["public"]["Enums"]["email_event_type"]
          p_url?: string
          p_user_agent?: string
        }
        Returns: undefined
      }
      search_poems: {
        Args: {
          p_collection?: Database["public"]["Enums"]["poem_collection"]
          p_query: string
        }
        Returns: {
          id: string
          slug: string
          title: string
        }[]
      }
      toggle_comment_reaction: {
        Args: { p_comment_id: string; p_emoji: string; p_visitor_id: string }
        Returns: {
          added: boolean
          mine: string[]
          reactions: Json
        }[]
      }
      toggle_like: {
        Args: { p_poem_id: string; p_visitor_id: string }
        Returns: {
          like_count: number
          liked: boolean
        }[]
      }
      upsert_subscriber: {
        Args: { p_email: string; p_notify_new_poems: boolean }
        Returns: {
          outcome: string
          subscriber: Database["public"]["Tables"]["subscribers"]["Row"]
        }[]
      }
    }
    Enums: {
      email_event_type: "open" | "click"
      email_kind: "poem" | "newsletter" | "comment_reply"
      email_log_status: "sending" | "sent" | "partial" | "failed"
      emoji_category:
        | "smileys"
        | "people"
        | "nature"
        | "food"
        | "travel"
        | "activities"
        | "objects"
        | "symbols"
        | "flags"
      poem_collection: "main" | "kinky"
      poem_status: "draft" | "published"
      subscriber_status: "active" | "unsubscribed"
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
      email_event_type: ["open", "click"],
      email_kind: ["poem", "newsletter", "comment_reply"],
      email_log_status: ["sending", "sent", "partial", "failed"],
      emoji_category: [
        "smileys",
        "people",
        "nature",
        "food",
        "travel",
        "activities",
        "objects",
        "symbols",
        "flags",
      ],
      poem_collection: ["main", "kinky"],
      poem_status: ["draft", "published"],
      subscriber_status: ["active", "unsubscribed"],
    },
  },
} as const
