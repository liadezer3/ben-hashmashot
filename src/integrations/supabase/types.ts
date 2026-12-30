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
    PostgrestVersion: "13.0.5"
  }
  public: {
    Tables: {
      app_reviews: {
        Row: {
          created_at: string
          display_name: string | null
          id: string
          is_approved: boolean | null
          rating: number
          review_text: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          display_name?: string | null
          id?: string
          is_approved?: boolean | null
          rating: number
          review_text?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          display_name?: string | null
          id?: string
          is_approved?: boolean | null
          rating?: number
          review_text?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      automation_history: {
        Row: {
          action: string
          automation_type: string
          created_at: string
          details: string | null
          executed_at: string
          id: string
          platform: string
          scheduled_time: string | null
          status: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          action: string
          automation_type: string
          created_at?: string
          details?: string | null
          executed_at?: string
          id?: string
          platform: string
          scheduled_time?: string | null
          status?: string
          user_id: string
        }
        Update: {
          action?: string
          automation_type?: string
          created_at?: string
          details?: string | null
          executed_at?: string
          id?: string
          platform?: string
          scheduled_time?: string | null
          status?: string
          user_id?: string
        }
        Relationships: []
      }
      bot_conversations: {
        Row: {
          channel: string
          content: string
          created_at: string
          external_id: string
          id: string
          role: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          channel: string
          content: string
          created_at?: string
          external_id: string
          id?: string
          role: string
          user_id?: string | null
        }
        Update: {
          channel?: string
          content?: string
          created_at?: string
          external_id?: string
          id?: string
          role?: string
          user_id?: string | null
        }
        Relationships: []
      }
      bot_link_codes: {
        Row: {
          code: string
          created_at: string
          expires_at: string
          id: string
          used_at: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          code: string
          created_at?: string
          expires_at?: string
          id?: string
          used_at?: string | null
          user_id: string
        }
        Update: {
          code?: string
          created_at?: string
          expires_at?: string
          id?: string
          used_at?: string | null
          user_id?: string
        }
        Relationships: []
      }
      bot_links: {
        Row: {
          channel: string
          created_at: string
          external_id: string
          id: string
          linked_at: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          channel: string
          created_at?: string
          external_id: string
          id?: string
          linked_at?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          channel?: string
          created_at?: string
          external_id?: string
          id?: string
          linked_at?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      candle_lighting_log: {
        Row: {
          blessing_said: boolean | null
          created_at: string
          id: string
          lit_at: string | null
          notes: string | null
          shabbat_date: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          blessing_said?: boolean | null
          created_at?: string
          id?: string
          lit_at?: string | null
          notes?: string | null
          shabbat_date: string
          user_id: string
        }
        Update: {
          blessing_said?: boolean | null
          created_at?: string
          id?: string
          lit_at?: string | null
          notes?: string | null
          shabbat_date?: string
          user_id?: string
        }
        Relationships: []
      }
      community_post_likes: {
        Row: {
          created_at: string
          id: string
          post_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          post_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          post_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "community_post_likes_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "community_posts"
            referencedColumns: ["id"]
          },
        ]
      }
      community_posts: {
        Row: {
          content: string | null
          created_at: string
          display_name: string
          id: string
          image_url: string | null
          likes_count: number
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          content?: string | null
          created_at?: string
          display_name?: string
          id?: string
          image_url?: string | null
          likes_count?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          content?: string | null
          created_at?: string
          display_name?: string
          id?: string
          image_url?: string | null
          likes_count?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      custom_playlists: {
        Row: {
          created_at: string
          id: string
          phase_key: string
          playlist_name: string
          spotify_uri: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          phase_key: string
          playlist_name?: string
          spotify_uri: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          phase_key?: string
          playlist_name?: string
          spotify_uri?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      family_events: {
        Row: {
          created_at: string
          event_date: string
          event_type: string
          group_id: string | null
          hebrew_date: string | null
          id: string
          is_recurring: boolean | null
          notes: string | null
          recurrence_type: string | null
          title: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          event_date: string
          event_type?: string
          group_id?: string | null
          hebrew_date?: string | null
          id?: string
          is_recurring?: boolean | null
          notes?: string | null
          recurrence_type?: string | null
          title: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          event_date?: string
          event_type?: string
          group_id?: string | null
          hebrew_date?: string | null
          id?: string
          is_recurring?: boolean | null
          notes?: string | null
          recurrence_type?: string | null
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "family_events_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "family_groups"
            referencedColumns: ["id"]
          },
        ]
      }
      family_group_members: {
        Row: {
          display_name: string
          group_id: string
          id: string
          joined_at: string
          role: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          display_name: string
          group_id: string
          id?: string
          joined_at?: string
          role?: string
          user_id: string
        }
        Update: {
          display_name?: string
          group_id?: string
          id?: string
          joined_at?: string
          role?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "family_group_members_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "family_groups"
            referencedColumns: ["id"]
          },
        ]
      }
      family_groups: {
        Row: {
          created_at: string
          created_by: string
          id: string
          invite_code: string
          name: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by: string
          id?: string
          invite_code?: string
          name: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string
          id?: string
          invite_code?: string
          name?: string
          updated_at?: string
        }
        Relationships: []
      }
      family_members: {
        Row: {
          auto_send_shabbat_times: boolean | null
          city: string | null
          created_at: string
          email: string | null
          id: string
          name: string
          notify_email: boolean | null
          notify_sms: boolean | null
          notify_whatsapp: boolean | null
          phone: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          auto_send_shabbat_times?: boolean | null
          city?: string | null
          created_at?: string
          email?: string | null
          id?: string
          name: string
          notify_email?: boolean | null
          notify_sms?: boolean | null
          notify_whatsapp?: boolean | null
          phone?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          auto_send_shabbat_times?: boolean | null
          city?: string | null
          created_at?: string
          email?: string | null
          id?: string
          name?: string
          notify_email?: boolean | null
          notify_sms?: boolean | null
          notify_whatsapp?: boolean | null
          phone?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      family_memories: {
        Row: {
          content: string | null
          created_at: string
          date: string | null
          id: string
          image_url: string | null
          parsha: string | null
          tags: string[] | null
          title: string
          type: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          content?: string | null
          created_at?: string
          date?: string | null
          id?: string
          image_url?: string | null
          parsha?: string | null
          tags?: string[] | null
          title: string
          type: string
          updated_at?: string
          user_id: string
        }
        Update: {
          content?: string | null
          created_at?: string
          date?: string | null
          id?: string
          image_url?: string | null
          parsha?: string | null
          tags?: string[] | null
          title?: string
          type?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      habit_logs: {
        Row: {
          created_at: string
          habit_key: string
          id: string
          log_date: string
          notes: string | null
          points: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          habit_key: string
          id?: string
          log_date?: string
          notes?: string | null
          points?: number
          user_id: string
        }
        Update: {
          created_at?: string
          habit_key?: string
          id?: string
          log_date?: string
          notes?: string | null
          points?: number
          user_id?: string
        }
        Relationships: []
      }
      invitation_guests: {
        Row: {
          created_at: string
          dish_to_bring: string | null
          guest_contact: string | null
          guest_name: string
          id: string
          invitation_id: string
          notes: string | null
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          dish_to_bring?: string | null
          guest_contact?: string | null
          guest_name: string
          id?: string
          invitation_id: string
          notes?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          dish_to_bring?: string | null
          guest_contact?: string | null
          guest_name?: string
          id?: string
          invitation_id?: string
          notes?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "invitation_guests_invitation_id_fkey"
            columns: ["invitation_id"]
            isOneToOne: false
            referencedRelation: "shabbat_invitations"
            referencedColumns: ["id"]
          },
        ]
      }
      notification_history: {
        Row: {
          created_at: string
          id: string
          message: string | null
          notification_type: string
          sent_at: string
          status: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          message?: string | null
          notification_type: string
          sent_at?: string
          status?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          message?: string | null
          notification_type?: string
          sent_at?: string
          status?: string
          user_id?: string
        }
        Relationships: []
      }
      notification_preferences: {
        Row: {
          created_at: string
          custom_message: string | null
          days_before_shabbat: number | null
          email: string | null
          email_days_before_shabbat: number | null
          email_enabled: boolean | null
          email_frequency: string
          email_morning_time: string | null
          email_reminder_time: string | null
          hours_before_shabbat: number | null
          id: string
          morning_time: string | null
          phone: string | null
          push_days_before_shabbat: number | null
          push_enabled: boolean | null
          push_frequency: string
          push_morning_time: string | null
          push_reminder_time: string | null
          shabbat_reminder_time: string | null
          sms_days_before_shabbat: number | null
          sms_enabled: boolean | null
          sms_frequency: string
          sms_morning_time: string | null
          sms_reminder_time: string | null
          telegram_chat_id: string | null
          telegram_days_before_shabbat: number | null
          telegram_enabled: boolean | null
          telegram_frequency: string
          telegram_morning_time: string | null
          telegram_reminder_time: string | null
          updated_at: string
          user_id: string
          whatsapp_days_before_shabbat: number | null
          whatsapp_enabled: boolean | null
          whatsapp_frequency: string
          whatsapp_morning_time: string | null
          whatsapp_reminder_time: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          custom_message?: string | null
          days_before_shabbat?: number | null
          email?: string | null
          email_days_before_shabbat?: number | null
          email_enabled?: boolean | null
          email_frequency?: string
          email_morning_time?: string | null
          email_reminder_time?: string | null
          hours_before_shabbat?: number | null
          id?: string
          morning_time?: string | null
          phone?: string | null
          push_days_before_shabbat?: number | null
          push_enabled?: boolean | null
          push_frequency?: string
          push_morning_time?: string | null
          push_reminder_time?: string | null
          shabbat_reminder_time?: string | null
          sms_days_before_shabbat?: number | null
          sms_enabled?: boolean | null
          sms_frequency?: string
          sms_morning_time?: string | null
          sms_reminder_time?: string | null
          telegram_chat_id?: string | null
          telegram_days_before_shabbat?: number | null
          telegram_enabled?: boolean | null
          telegram_frequency?: string
          telegram_morning_time?: string | null
          telegram_reminder_time?: string | null
          updated_at?: string
          user_id: string
          whatsapp_days_before_shabbat?: number | null
          whatsapp_enabled?: boolean | null
          whatsapp_frequency?: string
          whatsapp_morning_time?: string | null
          whatsapp_reminder_time?: string | null
        }
        Update: {
          created_at?: string
          custom_message?: string | null
          days_before_shabbat?: number | null
          email?: string | null
          email_days_before_shabbat?: number | null
          email_enabled?: boolean | null
          email_frequency?: string
          email_morning_time?: string | null
          email_reminder_time?: string | null
          hours_before_shabbat?: number | null
          id?: string
          morning_time?: string | null
          phone?: string | null
          push_days_before_shabbat?: number | null
          push_enabled?: boolean | null
          push_frequency?: string
          push_morning_time?: string | null
          push_reminder_time?: string | null
          shabbat_reminder_time?: string | null
          sms_days_before_shabbat?: number | null
          sms_enabled?: boolean | null
          sms_frequency?: string
          sms_morning_time?: string | null
          sms_reminder_time?: string | null
          telegram_chat_id?: string | null
          telegram_days_before_shabbat?: number | null
          telegram_enabled?: boolean | null
          telegram_frequency?: string
          telegram_morning_time?: string | null
          telegram_reminder_time?: string | null
          updated_at?: string
          user_id?: string
          whatsapp_days_before_shabbat?: number | null
          whatsapp_enabled?: boolean | null
          whatsapp_frequency?: string
          whatsapp_morning_time?: string | null
          whatsapp_reminder_time?: string | null
        }
        Relationships: []
      }
      omer_counts: {
        Row: {
          counted_at: string
          created_at: string
          day_number: number
          id: string
          user_id: string
          year: number
        }
        ComputedFields: never
        Insert: {
          counted_at?: string
          created_at?: string
          day_number: number
          id?: string
          user_id: string
          year?: number
        }
        Update: {
          counted_at?: string
          created_at?: string
          day_number?: number
          id?: string
          user_id?: string
          year?: number
        }
        Relationships: []
      }
      profiles: {
        Row: {
          city: string | null
          created_at: string
          email: string | null
          full_name: string | null
          id: string
          phone: string | null
          telegram_chat_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          city?: string | null
          created_at?: string
          email?: string | null
          full_name?: string | null
          id: string
          phone?: string | null
          telegram_chat_id?: string | null
          updated_at?: string
        }
        Update: {
          city?: string | null
          created_at?: string
          email?: string | null
          full_name?: string | null
          id?: string
          phone?: string | null
          telegram_chat_id?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      push_subscriptions: {
        Row: {
          auth: string
          created_at: string
          endpoint: string
          id: string
          p256dh: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          auth: string
          created_at?: string
          endpoint: string
          id?: string
          p256dh: string
          updated_at?: string
          user_id: string
        }
        Update: {
          auth?: string
          created_at?: string
          endpoint?: string
          id?: string
          p256dh?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      saved_locations: {
        Row: {
          city: string
          created_at: string
          id: string
          is_primary: boolean | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          city: string
          created_at?: string
          id?: string
          is_primary?: boolean | null
          updated_at?: string
          user_id: string
        }
        Update: {
          city?: string
          created_at?: string
          id?: string
          is_primary?: boolean | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      shabbat_email_deliveries: {
        Row: {
          claimed_at: string
          created_at: string
          email_type: string
          error_message: string | null
          id: string
          idempotency_key: string
          provider_message_id: string | null
          recipient_email: string
          sent_at: string | null
          status: string
          updated_at: string
          user_id: string | null
          week_key: string
        }
        ComputedFields: never
        Insert: {
          claimed_at?: string
          created_at?: string
          email_type: string
          error_message?: string | null
          id?: string
          idempotency_key: string
          provider_message_id?: string | null
          recipient_email: string
          sent_at?: string | null
          status?: string
          updated_at?: string
          user_id?: string | null
          week_key: string
        }
        Update: {
          claimed_at?: string
          created_at?: string
          email_type?: string
          error_message?: string | null
          id?: string
          idempotency_key?: string
          provider_message_id?: string | null
          recipient_email?: string
          sent_at?: string | null
          status?: string
          updated_at?: string
          user_id?: string | null
          week_key?: string
        }
        Relationships: []
      }
      shabbat_invitations: {
        Row: {
          address: string | null
          candle_lighting: string | null
          created_at: string
          havdalah: string | null
          host_name: string
          id: string
          invite_code: string
          max_guests: number | null
          message: string | null
          shabbat_date: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          address?: string | null
          candle_lighting?: string | null
          created_at?: string
          havdalah?: string | null
          host_name?: string
          id?: string
          invite_code?: string
          max_guests?: number | null
          message?: string | null
          shabbat_date: string
          updated_at?: string
          user_id: string
        }
        Update: {
          address?: string | null
          candle_lighting?: string | null
          created_at?: string
          havdalah?: string | null
          host_name?: string
          id?: string
          invite_code?: string
          max_guests?: number | null
          message?: string | null
          shabbat_date?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      shabbat_ratings: {
        Row: {
          created_at: string
          id: string
          notes: string | null
          parsha: string | null
          rating: number
          shabbat_date: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          notes?: string | null
          parsha?: string | null
          rating: number
          shabbat_date: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          notes?: string | null
          parsha?: string | null
          rating?: number
          shabbat_date?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      shabbat_tasks: {
        Row: {
          created_at: string
          id: string
          is_completed: boolean | null
          is_default: boolean | null
          sort_order: number | null
          title: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          is_completed?: boolean | null
          is_default?: boolean | null
          sort_order?: number | null
          title: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          is_completed?: boolean | null
          is_default?: boolean | null
          sort_order?: number | null
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      shared_tasks: {
        Row: {
          completed_by: string | null
          completed_by_name: string | null
          created_at: string
          created_by: string
          created_by_name: string
          group_id: string
          id: string
          is_completed: boolean | null
          sort_order: number | null
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          completed_by?: string | null
          completed_by_name?: string | null
          created_at?: string
          created_by: string
          created_by_name: string
          group_id: string
          id?: string
          is_completed?: boolean | null
          sort_order?: number | null
          title: string
          updated_at?: string
        }
        Update: {
          completed_by?: string | null
          completed_by_name?: string | null
          created_at?: string
          created_by?: string
          created_by_name?: string
          group_id?: string
          id?: string
          is_completed?: boolean | null
          sort_order?: number | null
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "shared_tasks_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "family_groups"
            referencedColumns: ["id"]
          },
        ]
      }
      shopping_list_items: {
        Row: {
          added_by: string
          added_by_name: string
          category: string | null
          created_at: string
          group_id: string
          id: string
          is_purchased: boolean | null
          purchased_by_name: string | null
          quantity: string | null
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          added_by: string
          added_by_name?: string
          category?: string | null
          created_at?: string
          group_id: string
          id?: string
          is_purchased?: boolean | null
          purchased_by_name?: string | null
          quantity?: string | null
          title: string
          updated_at?: string
        }
        Update: {
          added_by?: string
          added_by_name?: string
          category?: string | null
          created_at?: string
          group_id?: string
          id?: string
          is_purchased?: boolean | null
          purchased_by_name?: string | null
          quantity?: string | null
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "shopping_list_items_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "family_groups"
            referencedColumns: ["id"]
          },
        ]
      }
      smart_home_settings: {
        Row: {
          created_at: string
          ha_config: Json | null
          hue_config: Json | null
          id: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          ha_config?: Json | null
          hue_config?: Json | null
          id?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          ha_config?: Json | null
          hue_config?: Json | null
          id?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      user_badges: {
        Row: {
          badge_key: string
          earned_at: string
          id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          badge_key: string
          earned_at?: string
          id?: string
          user_id: string
        }
        Update: {
          badge_key?: string
          earned_at?: string
          id?: string
          user_id?: string
        }
        Relationships: []
      }
      user_preferences: {
        Row: {
          channels: NonNullable<Json>
          created_at: string
          custom_offsets: Json | null
          id: string
          language: Database["public"]["Enums"]["app_language"]
          location: Json | null
          minhag: string | null
          multiple_locations: Json | null
          observance_level: Database["public"]["Enums"]["observance_level"]
          silent_during_shabbat: boolean
          timezone: string | null
          updated_at: string
          user_id: string
          verified_channels: NonNullable<Json>
          zmanim_preset: Database["public"]["Enums"]["zmanim_preset"]
        }
        ComputedFields: never
        Insert: {
          channels?: NonNullable<Json>
          created_at?: string
          custom_offsets?: Json | null
          id?: string
          language?: Database["public"]["Enums"]["app_language"]
          location?: Json | null
          minhag?: string | null
          multiple_locations?: Json | null
          observance_level?: Database["public"]["Enums"]["observance_level"]
          silent_during_shabbat?: boolean
          timezone?: string | null
          updated_at?: string
          user_id: string
          verified_channels?: NonNullable<Json>
          zmanim_preset?: Database["public"]["Enums"]["zmanim_preset"]
        }
        Update: {
          channels?: NonNullable<Json>
          created_at?: string
          custom_offsets?: Json | null
          id?: string
          language?: Database["public"]["Enums"]["app_language"]
          location?: Json | null
          minhag?: string | null
          multiple_locations?: Json | null
          observance_level?: Database["public"]["Enums"]["observance_level"]
          silent_during_shabbat?: boolean
          timezone?: string | null
          updated_at?: string
          user_id?: string
          verified_channels?: NonNullable<Json>
          zmanim_preset?: Database["public"]["Enums"]["zmanim_preset"]
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      whatsapp_bot_reminders: {
        Row: {
          before_candles_enabled: boolean
          city: string
          created_at: string
          friday_enabled: boolean
          friday_time: string
          id: string
          is_active: boolean
          label: string | null
          last_sent_before_candles: string | null
          last_sent_friday: string | null
          last_sent_thursday: string | null
          minutes_before_candles: number
          phone: string
          thursday_enabled: boolean
          thursday_time: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          before_candles_enabled?: boolean
          city?: string
          created_at?: string
          friday_enabled?: boolean
          friday_time?: string
          id?: string
          is_active?: boolean
          label?: string | null
          last_sent_before_candles?: string | null
          last_sent_friday?: string | null
          last_sent_thursday?: string | null
          minutes_before_candles?: number
          phone: string
          thursday_enabled?: boolean
          thursday_time?: string
          updated_at?: string
        }
        Update: {
          before_candles_enabled?: boolean
          city?: string
          created_at?: string
          friday_enabled?: boolean
          friday_time?: string
          id?: string
          is_active?: boolean
          label?: string | null
          last_sent_before_candles?: string | null
          last_sent_friday?: string | null
          last_sent_thursday?: string | null
          minutes_before_candles?: number
          phone?: string
          thursday_enabled?: boolean
          thursday_time?: string
          updated_at?: string
        }
        Relationships: []
      }
      "זמני שבת וחג": {
        Row: {
          City: string | null
          created_at: string
          id: number
          Phone: string | null
        }
        ComputedFields: never
        Insert: {
          City?: string | null
          created_at?: string
          id?: number
          Phone?: string | null
        }
        Update: {
          City?: string | null
          created_at?: string
          id?: number
          Phone?: string | null
        }
        Relationships: []
      }
    }
    Views: {
      public_app_reviews: {
        Row: {
          created_at: string | null
          display_name: string | null
          id: string | null
          rating: number | null
          review_text: string | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          display_name?: string | null
          id?: string | null
          rating?: number | null
          review_text?: string | null
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          display_name?: string | null
          id?: string | null
          rating?: number | null
          review_text?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
    }
    Functions: {
      award_qualified_badges: {
        Args: Record<PropertyKey, never>
        Returns: string[]
      }
      claim_shabbat_email: {
        Args: {
          p_email_type: string
          p_idempotency_key: string
          p_recipient_email: string
          p_user_id: string
          p_week_key: string
        }
        Returns: string
      }
      create_bot_link_code: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      get_family_group_by_invite: {
        Args: { _code: string }
        Returns: {
          id: string
          invite_code: string
          name: string
        }[]
      }
      get_invitation_by_code: {
        Args: { _code: string }
        Returns: {
          address: string
          candle_lighting: string
          havdalah: string
          host_name: string
          id: string
          message: string
          shabbat_date: string
        }[]
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      is_family_group_admin: {
        Args: { _group_id: string; _user_id: string }
        Returns: boolean
      }
      is_family_group_member: {
        Args: { _group_id: string; _user_id: string }
        Returns: boolean
      }
      join_family_group_by_code: {
        Args: { p_display_name: string; p_invite_code: string }
        Returns: string
      }
      redeem_bot_link_code: {
        Args: { p_channel: string; p_code: string; p_external_id: string }
        Returns: string
      }
      rsvp_to_invitation: {
        Args: {
          p_dish?: string
          p_guest_contact?: string
          p_guest_name: string
          p_invite_code: string
          p_notes?: string
          p_status: string
        }
        Returns: string
      }
    }
    Enums: {
      app_language: "he" | "en"
      app_role: "admin" | "user"
      observance_level: "religious" | "traditional" | "secular"
      zmanim_preset: "strict" | "standard" | "lenient" | "custom"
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
      app_language: ["he", "en"],
      app_role: ["admin", "user"],
      observance_level: ["religious", "traditional", "secular"],
      zmanim_preset: ["strict", "standard", "lenient", "custom"],
    },
  },
} as const
