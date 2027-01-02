export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  graphql_public: {
    Tables: {
      [_ in never]: never
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      graphql: {
        Args: {
          extensions?: Json
          operationName?: string
          query?: string
          variables?: Json
        }
        Returns: Json
      }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
  public: {
    Tables: {
      attendants: {
        Row: {
          archived_at: string | null
          created_at: string
          id: string
          name: string
          org_id: string
        }
        Insert: {
          archived_at?: string | null
          created_at?: string
          id?: string
          name: string
          org_id: string
        }
        Update: {
          archived_at?: string | null
          created_at?: string
          id?: string
          name?: string
          org_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "attendants_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      bookings: {
        Row: {
          created_at: string
          created_by: string | null
          date: string
          departure: string | null
          id: string
          lead_id: string
          notes: string | null
          org_id: string
          pax: number | null
          pickup_time: string | null
          place: string | null
          tour_id: string | null
          tour_name: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          date: string
          departure?: string | null
          id?: string
          lead_id: string
          notes?: string | null
          org_id: string
          pax?: number | null
          pickup_time?: string | null
          place?: string | null
          tour_id?: string | null
          tour_name: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          date?: string
          departure?: string | null
          id?: string
          lead_id?: string
          notes?: string | null
          org_id?: string
          pax?: number | null
          pickup_time?: string | null
          place?: string | null
          tour_id?: string | null
          tour_name?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "bookings_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bookings_lead_id_fkey"
            columns: ["lead_id"]
            isOneToOne: false
            referencedRelation: "leads"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bookings_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      catalog_products: {
        Row: {
          code: string
          name: string
          org_id: string
          updated_at: string
        }
        Insert: {
          code: string
          name: string
          org_id: string
          updated_at?: string
        }
        Update: {
          code?: string
          name?: string
          org_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "catalog_products_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      contact_notes: {
        Row: {
          author_id: string | null
          body: string
          contact_id: string
          created_at: string
          id: string
          org_id: string
        }
        Insert: {
          author_id?: string | null
          body: string
          contact_id: string
          created_at?: string
          id?: string
          org_id: string
        }
        Update: {
          author_id?: string | null
          body?: string
          contact_id?: string
          created_at?: string
          id?: string
          org_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "contact_notes_author_id_fkey"
            columns: ["author_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "contact_notes_contact_id_fkey"
            columns: ["contact_id"]
            isOneToOne: false
            referencedRelation: "contacts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "contact_notes_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      contacts: {
        Row: {
          channel: string
          created_at: string
          custom_attributes: Json | null
          id: string
          imported: boolean
          kind: string
          kind_locked: boolean
          last_seen_at: string | null
          name: string | null
          org_id: string
          phone: string | null
          updated_at: string
        }
        Insert: {
          channel?: string
          created_at?: string
          custom_attributes?: Json | null
          id?: string
          imported?: boolean
          kind?: string
          kind_locked?: boolean
          last_seen_at?: string | null
          name?: string | null
          org_id: string
          phone?: string | null
          updated_at?: string
        }
        Update: {
          channel?: string
          created_at?: string
          custom_attributes?: Json | null
          id?: string
          imported?: boolean
          kind?: string
          kind_locked?: boolean
          last_seen_at?: string | null
          name?: string | null
          org_id?: string
          phone?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "contacts_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      conversation_events: {
        Row: {
          actor_id: string | null
          conversation_id: string
          created_at: string
          id: string
          org_id: string
          type: string
        }
        Insert: {
          actor_id?: string | null
          conversation_id: string
          created_at?: string
          id?: string
          org_id: string
          type: string
        }
        Update: {
          actor_id?: string | null
          conversation_id?: string
          created_at?: string
          id?: string
          org_id?: string
          type?: string
        }
        Relationships: [
          {
            foreignKeyName: "conversation_events_actor_id_fkey"
            columns: ["actor_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "conversation_events_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "conversations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "conversation_events_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      conversation_reads: {
        Row: {
          conversation_id: string
          last_read_at: string
          marked_unread: boolean
          user_id: string
        }
        Insert: {
          conversation_id: string
          last_read_at?: string
          marked_unread?: boolean
          user_id: string
        }
        Update: {
          conversation_id?: string
          last_read_at?: string
          marked_unread?: boolean
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "conversation_reads_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "conversations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "conversation_reads_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      conversations: {
        Row: {
          assigned_agent_id: string | null
          bot_active: boolean
          contact_id: string
          created_at: string
          deleted_at: string | null
          id: string
          last_message_at: string | null
          org_id: string
          status: Database["public"]["Enums"]["conversation_status"]
          updated_at: string
        }
        Insert: {
          assigned_agent_id?: string | null
          bot_active?: boolean
          contact_id: string
          created_at?: string
          deleted_at?: string | null
          id?: string
          last_message_at?: string | null
          org_id: string
          status?: Database["public"]["Enums"]["conversation_status"]
          updated_at?: string
        }
        Update: {
          assigned_agent_id?: string | null
          bot_active?: boolean
          contact_id?: string
          created_at?: string
          deleted_at?: string | null
          id?: string
          last_message_at?: string | null
          org_id?: string
          status?: Database["public"]["Enums"]["conversation_status"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "conversations_assigned_agent_id_fkey"
            columns: ["assigned_agent_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "conversations_contact_id_fkey"
            columns: ["contact_id"]
            isOneToOne: false
            referencedRelation: "contacts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "conversations_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      email_log: {
        Row: {
          created_at: string
          dedupe_key: string
          id: string
          kind: string
          org_id: string | null
          recipients: string[]
        }
        Insert: {
          created_at?: string
          dedupe_key: string
          id?: string
          kind: string
          org_id?: string | null
          recipients?: string[]
        }
        Update: {
          created_at?: string
          dedupe_key?: string
          id?: string
          kind?: string
          org_id?: string | null
          recipients?: string[]
        }
        Relationships: [
          {
            foreignKeyName: "email_log_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      embeddings: {
        Row: {
          content: string
          embedding: string | null
          id: number
          metadata: Json | null
        }
        Insert: {
          content: string
          embedding?: string | null
          id?: number
          metadata?: Json | null
        }
        Update: {
          content?: string
          embedding?: string | null
          id?: number
          metadata?: Json | null
        }
        Relationships: []
      }
      feedback: {
        Row: {
          created_at: string
          emailed: boolean
          id: string
          image_path: string | null
          kind: string
          message: string
          org_id: string | null
          page: string | null
          user_agent: string | null
          user_id: string | null
        }
        Insert: {
          created_at?: string
          emailed?: boolean
          id?: string
          image_path?: string | null
          kind: string
          message: string
          org_id?: string | null
          page?: string | null
          user_agent?: string | null
          user_id?: string | null
        }
        Update: {
          created_at?: string
          emailed?: boolean
          id?: string
          image_path?: string | null
          kind?: string
          message?: string
          org_id?: string | null
          page?: string | null
          user_agent?: string | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "feedback_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "feedback_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      leads: {
        Row: {
          amount: number | null
          closed_at: string | null
          closed_by: string | null
          closed_by_attendant_id: string | null
          contact_id: string
          conversation_id: string | null
          created_at: string
          currency: string | null
          extracted_at: string | null
          id: string
          intent: string | null
          locked_fields: string[]
          metadata: Json | null
          next_step: string | null
          org_id: string
          status: Database["public"]["Enums"]["lead_status"]
          summary: string | null
          tour_interest: string | null
          updated_at: string
        }
        Insert: {
          amount?: number | null
          closed_at?: string | null
          closed_by?: string | null
          closed_by_attendant_id?: string | null
          contact_id: string
          conversation_id?: string | null
          created_at?: string
          currency?: string | null
          extracted_at?: string | null
          id?: string
          intent?: string | null
          locked_fields?: string[]
          metadata?: Json | null
          next_step?: string | null
          org_id: string
          status?: Database["public"]["Enums"]["lead_status"]
          summary?: string | null
          tour_interest?: string | null
          updated_at?: string
        }
        Update: {
          amount?: number | null
          closed_at?: string | null
          closed_by?: string | null
          closed_by_attendant_id?: string | null
          contact_id?: string
          conversation_id?: string | null
          created_at?: string
          currency?: string | null
          extracted_at?: string | null
          id?: string
          intent?: string | null
          locked_fields?: string[]
          metadata?: Json | null
          next_step?: string | null
          org_id?: string
          status?: Database["public"]["Enums"]["lead_status"]
          summary?: string | null
          tour_interest?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "leads_closed_by_attendant_id_fkey"
            columns: ["closed_by_attendant_id"]
            isOneToOne: false
            referencedRelation: "attendants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "leads_closed_by_fkey"
            columns: ["closed_by"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "leads_contact_id_fkey"
            columns: ["contact_id"]
            isOneToOne: false
            referencedRelation: "contacts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "leads_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "conversations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "leads_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      login_attempts: {
        Row: {
          attempted_at: string
          id: string
          identifier: string
          success: boolean
        }
        Insert: {
          attempted_at?: string
          id?: string
          identifier: string
          success: boolean
        }
        Update: {
          attempted_at?: string
          id?: string
          identifier?: string
          success?: boolean
        }
        Relationships: []
      }
      messages: {
        Row: {
          agent_reaction: string | null
          attendant_id: string | null
          channel: string
          client_reaction: string | null
          content: string
          conversation_id: string
          created_at: string
          delivery_error_code: number | null
          delivery_status: string | null
          delivery_updated_at: string | null
          from_bot: boolean
          id: string
          imported: boolean
          media_type: string | null
          media_url: string | null
          order_data: Json | null
          role: string
          sender_id: string | null
          template_category: string | null
          template_language: string | null
          template_name: string | null
          wa_message_id: string | null
        }
        Insert: {
          agent_reaction?: string | null
          attendant_id?: string | null
          channel?: string
          client_reaction?: string | null
          content: string
          conversation_id: string
          created_at?: string
          delivery_error_code?: number | null
          delivery_status?: string | null
          delivery_updated_at?: string | null
          from_bot?: boolean
          id?: string
          imported?: boolean
          media_type?: string | null
          media_url?: string | null
          order_data?: Json | null
          role: string
          sender_id?: string | null
          template_category?: string | null
          template_language?: string | null
          template_name?: string | null
          wa_message_id?: string | null
        }
        Update: {
          agent_reaction?: string | null
          attendant_id?: string | null
          channel?: string
          client_reaction?: string | null
          content?: string
          conversation_id?: string
          created_at?: string
          delivery_error_code?: number | null
          delivery_status?: string | null
          delivery_updated_at?: string | null
          from_bot?: boolean
          id?: string
          imported?: boolean
          media_type?: string | null
          media_url?: string | null
          order_data?: Json | null
          role?: string
          sender_id?: string | null
          template_category?: string | null
          template_language?: string | null
          template_name?: string | null
          wa_message_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "messages_attendant_id_fkey"
            columns: ["attendant_id"]
            isOneToOne: false
            referencedRelation: "attendants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "messages_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "conversations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "messages_sender_id_fkey"
            columns: ["sender_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      organizations: {
        Row: {
          bot_config: Json | null
          business_info: Json
          created_at: string
          faqs: Json | null
          features: string[]
          id: string
          is_beta: boolean
          knowledge_edits: Json
          logo_path: string | null
          name: string
          onboarded_at: string | null
          plan: Database["public"]["Enums"]["plan_type"]
          prompt: string | null
          slug: string
          status: Database["public"]["Enums"]["status_type"]
          tours: Json
          updated_at: string
        }
        Insert: {
          bot_config?: Json | null
          business_info?: Json
          created_at?: string
          faqs?: Json | null
          features?: string[]
          id?: string
          is_beta?: boolean
          knowledge_edits?: Json
          logo_path?: string | null
          name: string
          onboarded_at?: string | null
          plan?: Database["public"]["Enums"]["plan_type"]
          prompt?: string | null
          slug: string
          status?: Database["public"]["Enums"]["status_type"]
          tours?: Json
          updated_at?: string
        }
        Update: {
          bot_config?: Json | null
          business_info?: Json
          created_at?: string
          faqs?: Json | null
          features?: string[]
          id?: string
          is_beta?: boolean
          knowledge_edits?: Json
          logo_path?: string | null
          name?: string
          onboarded_at?: string | null
          plan?: Database["public"]["Enums"]["plan_type"]
          prompt?: string | null
          slug?: string
          status?: Database["public"]["Enums"]["status_type"]
          tours?: Json
          updated_at?: string
        }
        Relationships: []
      }
      pickup_places: {
        Row: {
          aliases: string[]
          created_at: string
          id: string
          name: string
          org_id: string
          zone_id: string
        }
        Insert: {
          aliases?: string[]
          created_at?: string
          id?: string
          name: string
          org_id: string
          zone_id: string
        }
        Update: {
          aliases?: string[]
          created_at?: string
          id?: string
          name?: string
          org_id?: string
          zone_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "pickup_places_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pickup_places_zone_id_fkey"
            columns: ["zone_id"]
            isOneToOne: false
            referencedRelation: "pickup_zones"
            referencedColumns: ["id"]
          },
        ]
      }
      pickup_times: {
        Row: {
          departure: number
          id: string
          org_id: string
          pickup_time: string
          place_id: string | null
          tour_id: string
          zone_id: string
        }
        Insert: {
          departure: number
          id?: string
          org_id: string
          pickup_time: string
          place_id?: string | null
          tour_id: string
          zone_id: string
        }
        Update: {
          departure?: number
          id?: string
          org_id?: string
          pickup_time?: string
          place_id?: string | null
          tour_id?: string
          zone_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "pickup_times_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pickup_times_place_id_fkey"
            columns: ["place_id"]
            isOneToOne: false
            referencedRelation: "pickup_places"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pickup_times_zone_id_fkey"
            columns: ["zone_id"]
            isOneToOne: false
            referencedRelation: "pickup_zones"
            referencedColumns: ["id"]
          },
        ]
      }
      pickup_tours: {
        Row: {
          departures: string[]
          operator: string | null
          org_id: string
          sort: number
          tour_id: string
        }
        Insert: {
          departures: string[]
          operator?: string | null
          org_id: string
          sort?: number
          tour_id: string
        }
        Update: {
          departures?: string[]
          operator?: string | null
          org_id?: string
          sort?: number
          tour_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "pickup_tours_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      pickup_zones: {
        Row: {
          created_at: string
          id: string
          name: string
          org_id: string
          sort: number
        }
        Insert: {
          created_at?: string
          id?: string
          name: string
          org_id: string
          sort?: number
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
          org_id?: string
          sort?: number
        }
        Relationships: [
          {
            foreignKeyName: "pickup_zones_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      quick_replies: {
        Row: {
          body: string
          created_at: string
          id: string
          name: string
          org_id: string
        }
        Insert: {
          body: string
          created_at?: string
          id?: string
          name: string
          org_id: string
        }
        Update: {
          body?: string
          created_at?: string
          id?: string
          name?: string
          org_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "quick_replies_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      stickers: {
        Row: {
          created_at: string
          created_by: string | null
          hash: string
          id: string
          org_id: string
          path: string
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          hash: string
          id?: string
          org_id: string
          path: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          hash?: string
          id?: string
          org_id?: string
          path?: string
        }
        Relationships: [
          {
            foreignKeyName: "stickers_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "stickers_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      subscriptions: {
        Row: {
          created_at: string
          current_period_end: string | null
          id: string
          org_id: string
          plan: Database["public"]["Enums"]["plan_type"]
          status: Database["public"]["Enums"]["subscription_status"]
          stripe_customer_id: string | null
          stripe_subscription_id: string | null
          updated_at: string
        }
        Insert: {
          created_at?: string
          current_period_end?: string | null
          id?: string
          org_id: string
          plan?: Database["public"]["Enums"]["plan_type"]
          status?: Database["public"]["Enums"]["subscription_status"]
          stripe_customer_id?: string | null
          stripe_subscription_id?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          current_period_end?: string | null
          id?: string
          org_id?: string
          plan?: Database["public"]["Enums"]["plan_type"]
          status?: Database["public"]["Enums"]["subscription_status"]
          stripe_customer_id?: string | null
          stripe_subscription_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "subscriptions_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: true
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      usage_events: {
        Row: {
          created_at: string
          device: string | null
          event: string
          id: number
          org_id: string
          path: string | null
          props: Json
          user_id: string | null
        }
        Insert: {
          created_at?: string
          device?: string | null
          event: string
          id?: never
          org_id: string
          path?: string | null
          props?: Json
          user_id?: string | null
        }
        Update: {
          created_at?: string
          device?: string | null
          event?: string
          id?: never
          org_id?: string
          path?: string | null
          props?: Json
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "usage_events_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "usage_events_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      users: {
        Row: {
          changelog_seen_at: string | null
          created_at: string
          email: string
          email_daily_summary: boolean
          full_name: string | null
          id: string
          is_shared: boolean
          notify_scope: string
          notify_sound: boolean
          org_id: string | null
          role: Database["public"]["Enums"]["user_role"]
          updated_at: string
        }
        Insert: {
          changelog_seen_at?: string | null
          created_at?: string
          email: string
          email_daily_summary?: boolean
          full_name?: string | null
          id: string
          is_shared?: boolean
          notify_scope?: string
          notify_sound?: boolean
          org_id?: string | null
          role?: Database["public"]["Enums"]["user_role"]
          updated_at?: string
        }
        Update: {
          changelog_seen_at?: string | null
          created_at?: string
          email?: string
          email_daily_summary?: boolean
          full_name?: string | null
          id?: string
          is_shared?: boolean
          notify_scope?: string
          notify_sound?: boolean
          org_id?: string | null
          role?: Database["public"]["Enums"]["user_role"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "users_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      web_chat_sessions: {
        Row: {
          contact_id: string
          conversation_id: string
          created_at: string
          id: string
          lang: string
          last_seen_at: string | null
          org_id: string
          source: string
          token_hash: string
        }
        Insert: {
          contact_id: string
          conversation_id: string
          created_at?: string
          id?: string
          lang?: string
          last_seen_at?: string | null
          org_id: string
          source?: string
          token_hash: string
        }
        Update: {
          contact_id?: string
          conversation_id?: string
          created_at?: string
          id?: string
          lang?: string
          last_seen_at?: string | null
          org_id?: string
          source?: string
          token_hash?: string
        }
        Relationships: [
          {
            foreignKeyName: "web_chat_sessions_contact_id_fkey"
            columns: ["contact_id"]
            isOneToOne: false
            referencedRelation: "contacts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "web_chat_sessions_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "conversations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "web_chat_sessions_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      whatsapp_accounts: {
        Row: {
          connected_at: string | null
          created_at: string | null
          id: string
          org_id: string
          payment_failed_at: string | null
          phone_number: string
          phone_number_id: string
          status: Database["public"]["Enums"]["status_type"] | null
          updated_at: string | null
          waba_id: string
        }
        Insert: {
          connected_at?: string | null
          created_at?: string | null
          id?: string
          org_id: string
          payment_failed_at?: string | null
          phone_number: string
          phone_number_id: string
          status?: Database["public"]["Enums"]["status_type"] | null
          updated_at?: string | null
          waba_id: string
        }
        Update: {
          connected_at?: string | null
          created_at?: string | null
          id?: string
          org_id?: string
          payment_failed_at?: string | null
          phone_number?: string
          phone_number_id?: string
          status?: Database["public"]["Enums"]["status_type"] | null
          updated_at?: string | null
          waba_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "whatsapp_accounts_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: true
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      auth_org_id: { Args: never; Returns: string }
      auth_org_starter_gated: { Args: never; Returns: boolean }
      auth_role: { Args: never; Returns: string }
      business_hours_for_day: {
        Args: { p_dow: number; p_hours: Json }
        Returns: Json
      }
      business_minutes: {
        Args: { p_from: string; p_hours: Json; p_to: string; p_tz: string }
        Returns: number
      }
      can_edit_knowledge: { Args: never; Returns: boolean }
      chat_media_orphans: { Args: { p_limit: number }; Returns: string[] }
      get_business_metrics: {
        Args: { p_from: string; p_to: string }
        Returns: Json
      }
      get_org_metrics: { Args: { p_from: string; p_to: string }; Returns: Json }
      get_org_metrics_month: { Args: { p_month: string }; Returns: Json }
      get_org_monthly_usage: { Args: never; Returns: Json }
      get_org_monthly_usage_history: {
        Args: { p_months?: number }
        Returns: Json
      }
      get_team_metrics: {
        Args: { p_from: string; p_to: string }
        Returns: Json
      }
      get_team_metrics_by_person: {
        Args: { p_from: string; p_to: string }
        Returns: Json
      }
      get_unread_counts: {
        Args: never
        Returns: {
          conversation_id: string
          unread: number
        }[]
      }
      get_user_org_id: { Args: never; Returns: string }
      mark_conversation_read: {
        Args: { p_conversation_id: string }
        Returns: undefined
      }
      mark_conversation_unread: {
        Args: { p_conversation_id: string }
        Returns: undefined
      }
      match_documents: {
        Args: { filter?: Json; match_count?: number; query_embedding: string }
        Returns: {
          content: string
          id: number
          metadata: Json
          similarity: number
        }[]
      }
      save_pickups: {
        Args: { p_places: Json; p_times: Json; p_tours: Json; p_zones: Json }
        Returns: undefined
      }
      search_customers: {
        Args: {
          p_filter?: string
          p_limit?: number
          p_offset?: number
          p_query?: string
        }
        Returns: Json
      }
      search_text: { Args: { p_text: string }; Returns: string }
      touch_knowledge: { Args: { p_sections: string[] }; Returns: undefined }
    }
    Enums: {
      conversation_status: "open" | "resolved" | "pending"
      lead_status: "new" | "contacted" | "qualified" | "converted" | "lost"
      plan_type: "starter" | "pro"
      status_type: "active" | "inactive" | "suspended"
      subscription_status:
        | "trialing"
        | "active"
        | "past_due"
        | "canceled"
        | "unpaid"
      user_role: "admin" | "agent" | "owner"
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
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
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  graphql_public: {
    Enums: {},
  },
  public: {
    Enums: {
      conversation_status: ["open", "resolved", "pending"],
      lead_status: ["new", "contacted", "qualified", "converted", "lost"],
      plan_type: ["starter", "pro"],
      status_type: ["active", "inactive", "suspended"],
      subscription_status: [
        "trialing",
        "active",
        "past_due",
        "canceled",
        "unpaid",
      ],
      user_role: ["admin", "agent", "owner"],
    },
  },
} as const

