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
      activity_log: {
        Row: {
          action: string
          created_at: string
          details: Json | null
          entity_id: string | null
          entity_title: string | null
          entity_type: string
          id: string
          ip_address: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          action: string
          created_at?: string
          details?: Json | null
          entity_id?: string | null
          entity_title?: string | null
          entity_type: string
          id?: string
          ip_address?: string | null
          user_id: string
        }
        Update: {
          action?: string
          created_at?: string
          details?: Json | null
          entity_id?: string | null
          entity_title?: string | null
          entity_type?: string
          id?: string
          ip_address?: string | null
          user_id?: string
        }
        Relationships: []
      }
      ai_daily_usage: {
        Row: {
          created_at: string
          id: string
          query_count: number
          updated_at: string
          usage_date: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          query_count?: number
          updated_at?: string
          usage_date: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          query_count?: number
          updated_at?: string
          usage_date?: string
          user_id?: string
        }
        Relationships: []
      }
      billable_hours: {
        Row: {
          case_id: string | null
          client_id: string | null
          created_at: string
          date: string
          description: string | null
          hours: number
          id: string
          is_sample: boolean
          rate: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          case_id?: string | null
          client_id?: string | null
          created_at?: string
          date?: string
          description?: string | null
          hours?: number
          id?: string
          is_sample?: boolean
          rate?: number
          user_id: string
        }
        Update: {
          case_id?: string | null
          client_id?: string | null
          created_at?: string
          date?: string
          description?: string | null
          hours?: number
          id?: string
          is_sample?: boolean
          rate?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "billable_hours_case_id_fkey"
            columns: ["case_id"]
            isOneToOne: false
            referencedRelation: "cases"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "billable_hours_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
        ]
      }
      calendar_events: {
        Row: {
          case_id: string | null
          created_at: string
          date: string
          description: string | null
          end_date: string | null
          id: string
          is_sample: boolean
          location: string | null
          source: string
          title: string
          type: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          case_id?: string | null
          created_at?: string
          date: string
          description?: string | null
          end_date?: string | null
          id?: string
          is_sample?: boolean
          location?: string | null
          source?: string
          title: string
          type?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          case_id?: string | null
          created_at?: string
          date?: string
          description?: string | null
          end_date?: string | null
          id?: string
          is_sample?: boolean
          location?: string | null
          source?: string
          title?: string
          type?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "calendar_events_case_id_fkey"
            columns: ["case_id"]
            isOneToOne: false
            referencedRelation: "cases"
            referencedColumns: ["id"]
          },
        ]
      }
      case_notes: {
        Row: {
          case_id: string
          content: string
          created_at: string
          id: string
          is_sample: boolean
          user_id: string
        }
        ComputedFields: never
        Insert: {
          case_id: string
          content: string
          created_at?: string
          id?: string
          is_sample?: boolean
          user_id: string
        }
        Update: {
          case_id?: string
          content?: string
          created_at?: string
          id?: string
          is_sample?: boolean
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "case_notes_case_id_fkey"
            columns: ["case_id"]
            isOneToOne: false
            referencedRelation: "cases"
            referencedColumns: ["id"]
          },
        ]
      }
      cases: {
        Row: {
          case_number: string | null
          case_status: string | null
          client_id: string | null
          cnr_number: string | null
          court: string | null
          court_complex: string | null
          created_at: string
          description: string | null
          ecourts_last_synced_at: string | null
          ecourts_sync_error: string | null
          ecourts_sync_status: string | null
          firm_id: string | null
          id: string
          is_sample: boolean
          judge: string | null
          next_hearing_date: string | null
          practice_area: string | null
          status: Database["public"]["Enums"]["case_status"]
          title: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          case_number?: string | null
          case_status?: string | null
          client_id?: string | null
          cnr_number?: string | null
          court?: string | null
          court_complex?: string | null
          created_at?: string
          description?: string | null
          ecourts_last_synced_at?: string | null
          ecourts_sync_error?: string | null
          ecourts_sync_status?: string | null
          firm_id?: string | null
          id?: string
          is_sample?: boolean
          judge?: string | null
          next_hearing_date?: string | null
          practice_area?: string | null
          status?: Database["public"]["Enums"]["case_status"]
          title: string
          updated_at?: string
          user_id: string
        }
        Update: {
          case_number?: string | null
          case_status?: string | null
          client_id?: string | null
          cnr_number?: string | null
          court?: string | null
          court_complex?: string | null
          created_at?: string
          description?: string | null
          ecourts_last_synced_at?: string | null
          ecourts_sync_error?: string | null
          ecourts_sync_status?: string | null
          firm_id?: string | null
          id?: string
          is_sample?: boolean
          judge?: string | null
          next_hearing_date?: string | null
          practice_area?: string | null
          status?: Database["public"]["Enums"]["case_status"]
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "cases_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cases_firm_id_fkey"
            columns: ["firm_id"]
            isOneToOne: false
            referencedRelation: "firms"
            referencedColumns: ["id"]
          },
        ]
      }
      clients: {
        Row: {
          address: string | null
          created_at: string
          email: string | null
          firm_id: string | null
          id: string
          is_sample: boolean
          name: string
          notes: string | null
          phone: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          address?: string | null
          created_at?: string
          email?: string | null
          firm_id?: string | null
          id?: string
          is_sample?: boolean
          name: string
          notes?: string | null
          phone?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          address?: string | null
          created_at?: string
          email?: string | null
          firm_id?: string | null
          id?: string
          is_sample?: boolean
          name?: string
          notes?: string | null
          phone?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "clients_firm_id_fkey"
            columns: ["firm_id"]
            isOneToOne: false
            referencedRelation: "firms"
            referencedColumns: ["id"]
          },
        ]
      }
      communication_log: {
        Row: {
          client_id: string
          content: string
          created_at: string
          id: string
          is_sample: boolean
          subject: string | null
          type: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          client_id: string
          content: string
          created_at?: string
          id?: string
          is_sample?: boolean
          subject?: string | null
          type?: string
          user_id: string
        }
        Update: {
          client_id?: string
          content?: string
          created_at?: string
          id?: string
          is_sample?: boolean
          subject?: string | null
          type?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "communication_log_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
        ]
      }
      conflict_checks: {
        Row: {
          created_at: string
          id: string
          query_text: string
          results: Json | null
          status: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          query_text: string
          results?: Json | null
          status?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          query_text?: string
          results?: Json | null
          status?: string
          user_id?: string
        }
        Relationships: []
      }
      contact_submissions: {
        Row: {
          case_type: string | null
          created_at: string
          email: string
          id: string
          message: string | null
          name: string
          phone: string | null
        }
        ComputedFields: never
        Insert: {
          case_type?: string | null
          created_at?: string
          email: string
          id?: string
          message?: string | null
          name: string
          phone?: string | null
        }
        Update: {
          case_type?: string | null
          created_at?: string
          email?: string
          id?: string
          message?: string | null
          name?: string
          phone?: string | null
        }
        Relationships: []
      }
      contracts: {
        Row: {
          created_at: string
          description: string | null
          expiry: string | null
          id: string
          party: string
          status: string
          title: string
          updated_at: string
          user_id: string
          value: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          expiry?: string | null
          id?: string
          party: string
          status?: string
          title: string
          updated_at?: string
          user_id: string
          value?: string | null
        }
        Update: {
          created_at?: string
          description?: string | null
          expiry?: string | null
          id?: string
          party?: string
          status?: string
          title?: string
          updated_at?: string
          user_id?: string
          value?: string | null
        }
        Relationships: []
      }
      documents: {
        Row: {
          case_id: string | null
          created_at: string
          file_path: string | null
          file_size: number | null
          file_type: string | null
          firm_id: string | null
          id: string
          title: string
          updated_at: string
          user_id: string
          version: number
        }
        ComputedFields: never
        Insert: {
          case_id?: string | null
          created_at?: string
          file_path?: string | null
          file_size?: number | null
          file_type?: string | null
          firm_id?: string | null
          id?: string
          title: string
          updated_at?: string
          user_id: string
          version?: number
        }
        Update: {
          case_id?: string | null
          created_at?: string
          file_path?: string | null
          file_size?: number | null
          file_type?: string | null
          firm_id?: string | null
          id?: string
          title?: string
          updated_at?: string
          user_id?: string
          version?: number
        }
        Relationships: [
          {
            foreignKeyName: "documents_case_id_fkey"
            columns: ["case_id"]
            isOneToOne: false
            referencedRelation: "cases"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "documents_firm_id_fkey"
            columns: ["firm_id"]
            isOneToOne: false
            referencedRelation: "firms"
            referencedColumns: ["id"]
          },
        ]
      }
      firm_invites: {
        Row: {
          accepted_at: string | null
          accepted_by: string | null
          created_at: string
          created_by: string
          email: string | null
          expires_at: string
          firm_id: string
          id: string
          invite_role: string
          kind: string
          max_uses: number | null
          revoked_at: string | null
          token_hash: string
          use_count: number
        }
        ComputedFields: never
        Insert: {
          accepted_at?: string | null
          accepted_by?: string | null
          created_at?: string
          created_by: string
          email?: string | null
          expires_at: string
          firm_id: string
          id?: string
          invite_role?: string
          kind: string
          max_uses?: number | null
          revoked_at?: string | null
          token_hash: string
          use_count?: number
        }
        Update: {
          accepted_at?: string | null
          accepted_by?: string | null
          created_at?: string
          created_by?: string
          email?: string | null
          expires_at?: string
          firm_id?: string
          id?: string
          invite_role?: string
          kind?: string
          max_uses?: number | null
          revoked_at?: string | null
          token_hash?: string
          use_count?: number
        }
        Relationships: [
          {
            foreignKeyName: "firm_invites_firm_id_fkey"
            columns: ["firm_id"]
            isOneToOne: false
            referencedRelation: "firms"
            referencedColumns: ["id"]
          },
        ]
      }
      firm_members: {
        Row: {
          created_at: string
          firm_id: string
          id: string
          member_role: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          firm_id: string
          id?: string
          member_role?: string
          user_id: string
        }
        Update: {
          created_at?: string
          firm_id?: string
          id?: string
          member_role?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "firm_members_firm_id_fkey"
            columns: ["firm_id"]
            isOneToOne: false
            referencedRelation: "firms"
            referencedColumns: ["id"]
          },
        ]
      }
      firms: {
        Row: {
          created_at: string
          id: string
          name: string
          owner_id: string
          seat_limit: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          name: string
          owner_id: string
          seat_limit?: number
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
          owner_id?: string
          seat_limit?: number
        }
        Relationships: []
      }
      hearings: {
        Row: {
          case_id: string
          court: string | null
          created_at: string
          date: string
          id: string
          is_sample: boolean
          judge: string | null
          notes: string | null
          outcome: string | null
          purpose: string | null
          source: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          case_id: string
          court?: string | null
          created_at?: string
          date: string
          id?: string
          is_sample?: boolean
          judge?: string | null
          notes?: string | null
          outcome?: string | null
          purpose?: string | null
          source?: string
          user_id: string
        }
        Update: {
          case_id?: string
          court?: string | null
          created_at?: string
          date?: string
          id?: string
          is_sample?: boolean
          judge?: string | null
          notes?: string | null
          outcome?: string | null
          purpose?: string | null
          source?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "hearings_case_id_fkey"
            columns: ["case_id"]
            isOneToOne: false
            referencedRelation: "cases"
            referencedColumns: ["id"]
          },
        ]
      }
      invoices: {
        Row: {
          amount: number
          case_id: string | null
          client_id: string | null
          created_at: string
          description: string | null
          due_date: string | null
          firm_id: string | null
          id: string
          invoice_number: string | null
          is_sample: boolean
          paid_date: string | null
          status: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          amount?: number
          case_id?: string | null
          client_id?: string | null
          created_at?: string
          description?: string | null
          due_date?: string | null
          firm_id?: string | null
          id?: string
          invoice_number?: string | null
          is_sample?: boolean
          paid_date?: string | null
          status?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          amount?: number
          case_id?: string | null
          client_id?: string | null
          created_at?: string
          description?: string | null
          due_date?: string | null
          firm_id?: string | null
          id?: string
          invoice_number?: string | null
          is_sample?: boolean
          paid_date?: string | null
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "invoices_case_id_fkey"
            columns: ["case_id"]
            isOneToOne: false
            referencedRelation: "cases"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "invoices_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "invoices_firm_id_fkey"
            columns: ["firm_id"]
            isOneToOne: false
            referencedRelation: "firms"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          avatar_url: string | null
          bar_council_number: string | null
          created_at: string
          expected_graduation_year: number | null
          firm_name: string | null
          free_access: boolean
          full_name: string | null
          id: string
          institution: string | null
          onboarding_completed: boolean
          phone: string | null
          sample_data_cleared: boolean
          sample_data_seeded: boolean
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          avatar_url?: string | null
          bar_council_number?: string | null
          created_at?: string
          expected_graduation_year?: number | null
          firm_name?: string | null
          free_access?: boolean
          full_name?: string | null
          id?: string
          institution?: string | null
          onboarding_completed?: boolean
          phone?: string | null
          sample_data_cleared?: boolean
          sample_data_seeded?: boolean
          updated_at?: string
          user_id: string
        }
        Update: {
          avatar_url?: string | null
          bar_council_number?: string | null
          created_at?: string
          expected_graduation_year?: number | null
          firm_name?: string | null
          free_access?: boolean
          full_name?: string | null
          id?: string
          institution?: string | null
          onboarding_completed?: boolean
          phone?: string | null
          sample_data_cleared?: boolean
          sample_data_seeded?: boolean
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      research_briefs: {
        Row: {
          case_id: string | null
          created_at: string
          id: string
          irac: NonNullable<Json>
          source_query: string | null
          title: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          case_id?: string | null
          created_at?: string
          id?: string
          irac: NonNullable<Json>
          source_query?: string | null
          title: string
          updated_at?: string
          user_id: string
        }
        Update: {
          case_id?: string | null
          created_at?: string
          id?: string
          irac?: NonNullable<Json>
          source_query?: string | null
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "research_briefs_case_id_fkey"
            columns: ["case_id"]
            isOneToOne: false
            referencedRelation: "cases"
            referencedColumns: ["id"]
          },
        ]
      }
      research_collection_items: {
        Row: {
          citations: Json | null
          collection_id: string
          content: string
          created_at: string
          id: string
          source_query: string | null
          title: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          citations?: Json | null
          collection_id: string
          content: string
          created_at?: string
          id?: string
          source_query?: string | null
          title?: string | null
          user_id: string
        }
        Update: {
          citations?: Json | null
          collection_id?: string
          content?: string
          created_at?: string
          id?: string
          source_query?: string | null
          title?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "research_collection_items_collection_id_fkey"
            columns: ["collection_id"]
            isOneToOne: false
            referencedRelation: "research_collections"
            referencedColumns: ["id"]
          },
        ]
      }
      research_collections: {
        Row: {
          created_at: string
          id: string
          name: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          name: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      saved_drafts: {
        Row: {
          content: string
          created_at: string
          document_type: string
          id: string
          is_sample: boolean
          parameters: Json | null
          parent_id: string | null
          status: string
          title: string
          updated_at: string
          user_id: string
          version: number
        }
        ComputedFields: never
        Insert: {
          content?: string
          created_at?: string
          document_type: string
          id?: string
          is_sample?: boolean
          parameters?: Json | null
          parent_id?: string | null
          status?: string
          title: string
          updated_at?: string
          user_id: string
          version?: number
        }
        Update: {
          content?: string
          created_at?: string
          document_type?: string
          id?: string
          is_sample?: boolean
          parameters?: Json | null
          parent_id?: string | null
          status?: string
          title?: string
          updated_at?: string
          user_id?: string
          version?: number
        }
        Relationships: [
          {
            foreignKeyName: "saved_drafts_parent_id_fkey"
            columns: ["parent_id"]
            isOneToOne: false
            referencedRelation: "saved_drafts"
            referencedColumns: ["id"]
          },
        ]
      }
      search_history: {
        Row: {
          created_at: string
          filters: Json | null
          id: string
          is_sample: boolean
          query_text: string
          query_type: string
          result_summary: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          filters?: Json | null
          id?: string
          is_sample?: boolean
          query_text: string
          query_type?: string
          result_summary?: string | null
          user_id: string
        }
        Update: {
          created_at?: string
          filters?: Json | null
          id?: string
          is_sample?: boolean
          query_text?: string
          query_type?: string
          result_summary?: string | null
          user_id?: string
        }
        Relationships: []
      }
      study_flashcards: {
        Row: {
          answer: string
          created_at: string
          deck_name: string
          id: string
          question: string
          source_query: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          answer: string
          created_at?: string
          deck_name?: string
          id?: string
          question: string
          source_query?: string | null
          user_id: string
        }
        Update: {
          answer?: string
          created_at?: string
          deck_name?: string
          id?: string
          question?: string
          source_query?: string | null
          user_id?: string
        }
        Relationships: []
      }
      tasks: {
        Row: {
          case_id: string
          completed: boolean
          created_at: string
          description: string | null
          due_date: string | null
          id: string
          is_sample: boolean
          title: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          case_id: string
          completed?: boolean
          created_at?: string
          description?: string | null
          due_date?: string | null
          id?: string
          is_sample?: boolean
          title: string
          user_id: string
        }
        Update: {
          case_id?: string
          completed?: boolean
          created_at?: string
          description?: string | null
          due_date?: string | null
          id?: string
          is_sample?: boolean
          title?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "tasks_case_id_fkey"
            columns: ["case_id"]
            isOneToOne: false
            referencedRelation: "cases"
            referencedColumns: ["id"]
          },
        ]
      }
      user_dashboard_layouts: {
        Row: {
          created_at: string
          id: string
          layout: NonNullable<Json>
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          layout?: NonNullable<Json>
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          layout?: NonNullable<Json>
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      user_preferences: {
        Row: {
          accent_color: string
          created_at: string
          id: string
          idle_timeout_minutes: number
          research_mode: string
          theme: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          accent_color?: string
          created_at?: string
          id?: string
          idle_timeout_minutes?: number
          research_mode?: string
          theme?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          accent_color?: string
          created_at?: string
          id?: string
          idle_timeout_minutes?: number
          research_mode?: string
          theme?: string
          updated_at?: string
          user_id?: string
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
          role?: Database["public"]["Enums"]["app_role"]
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
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      can_access_case: { Args: { _case_id: string }; Returns: boolean }
      can_access_client: { Args: { _client_id: string }; Returns: boolean }
      can_edit_record: {
        Args: { _firm_id: string; _owner: string }
        Returns: boolean
      }
      can_view_record: {
        Args: { _firm_id: string; _owner: string }
        Returns: boolean
      }
      can_view_shared_file: { Args: { _path: string }; Returns: boolean }
      create_firm: { Args: { _name: string }; Returns: string }
      create_firm_invite: {
        Args: {
          _email?: string
          _kind: string
          _max_uses?: number
          _role?: string
        }
        Returns: Json
      }
      get_ai_usage_today: { Args: Record<PropertyKey, never>; Returns: Json }
      get_my_firm_roster: {
        Args: Record<PropertyKey, never>
        Returns: {
          avatar_url: string
          full_name: string
          joined_at: string
          member_role: string
          user_id: string
        }[]
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      is_firm_manager: {
        Args: { _firm_id: string; _user_id: string }
        Returns: boolean
      }
      is_firm_member: {
        Args: { _firm_id: string; _user_id: string }
        Returns: boolean
      }
      redeem_firm_invite: { Args: { _token: string }; Returns: string }
      refund_ai_query: { Args: Record<PropertyKey, never>; Returns: undefined }
      remove_firm_member: { Args: { _user_id: string }; Returns: undefined }
      revoke_firm_invite: { Args: { _invite_id: string }; Returns: undefined }
      set_firm_member_role: {
        Args: { _role: string; _user_id: string }
        Returns: undefined
      }
      set_initial_role: {
        Args: { _role: Database["public"]["Enums"]["app_role"] }
        Returns: undefined
      }
      try_consume_ai_query: { Args: Record<PropertyKey, never>; Returns: Json }
    }
    Enums: {
      app_role:
        | "student"
        | "individual_lawyer"
        | "law_firm"
        | "organization"
        | "admin"
      case_status: "active" | "pending" | "closed" | "won" | "lost" | "settled"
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
      app_role: [
        "student",
        "individual_lawyer",
        "law_firm",
        "organization",
        "admin",
      ],
      case_status: ["active", "pending", "closed", "won", "lost", "settled"],
    },
  },
} as const
