export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type Database = {
  public: {
    Tables: {
      behavior_events: {
        Row: {
          commitment_id: string | null;
          event_payload: Json;
          event_type: string;
          id: string;
          occurred_at: string;
          occurrence_id: string | null;
          user_id: string;
        };
        Insert: {
          commitment_id?: string | null;
          event_payload?: Json;
          event_type: string;
          id?: string;
          occurred_at?: string;
          occurrence_id?: string | null;
          user_id: string;
        };
        Update: {
          commitment_id?: string | null;
          event_payload?: Json;
          event_type?: string;
          id?: string;
          occurred_at?: string;
          occurrence_id?: string | null;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "behavior_events_commitment_id_fkey";
            columns: ["commitment_id"];
            isOneToOne: false;
            referencedRelation: "commitments";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "behavior_events_occurrence_id_fkey";
            columns: ["occurrence_id"];
            isOneToOne: false;
            referencedRelation: "commitment_occurrences";
            referencedColumns: ["id"];
          },
        ];
      };
      check_ins: {
        Row: {
          check_in_type: string;
          clarity_rating: number | null;
          created_at: string;
          energy_rating: number | null;
          focus_rating: number | null;
          id: string;
          note: string | null;
          occurrence_id: string;
          perceived_difficulty: number | null;
          primary_blocker: string | null;
          satisfaction_rating: number | null;
          secondary_blockers: Json;
          user_id: string;
        };
        Insert: {
          check_in_type: string;
          clarity_rating?: number | null;
          created_at?: string;
          energy_rating?: number | null;
          focus_rating?: number | null;
          id?: string;
          note?: string | null;
          occurrence_id: string;
          perceived_difficulty?: number | null;
          primary_blocker?: string | null;
          satisfaction_rating?: number | null;
          secondary_blockers?: Json;
          user_id: string;
        };
        Update: {
          check_in_type?: string;
          clarity_rating?: number | null;
          created_at?: string;
          energy_rating?: number | null;
          focus_rating?: number | null;
          id?: string;
          note?: string | null;
          occurrence_id?: string;
          perceived_difficulty?: number | null;
          primary_blocker?: string | null;
          satisfaction_rating?: number | null;
          secondary_blockers?: Json;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "check_ins_occurrence_id_fkey";
            columns: ["occurrence_id"];
            isOneToOne: false;
            referencedRelation: "commitment_occurrences";
            referencedColumns: ["id"];
          },
        ];
      };
      coaching_insights: {
        Row: {
          commitment_id: string | null;
          confidence_label: string;
          dismissed_at: string | null;
          evidence_count: number;
          experiment_suggestion: string | null;
          generated_at: string;
          id: string;
          insight_type: string;
          metadata: Json;
          observation: string;
          recommendation: string | null;
          title: string;
          user_id: string;
        };
        Insert: {
          commitment_id?: string | null;
          confidence_label: string;
          dismissed_at?: string | null;
          evidence_count?: number;
          experiment_suggestion?: string | null;
          generated_at?: string;
          id?: string;
          insight_type: string;
          metadata?: Json;
          observation: string;
          recommendation?: string | null;
          title: string;
          user_id: string;
        };
        Update: {
          commitment_id?: string | null;
          confidence_label?: string;
          dismissed_at?: string | null;
          evidence_count?: number;
          experiment_suggestion?: string | null;
          generated_at?: string;
          id?: string;
          insight_type?: string;
          metadata?: Json;
          observation?: string;
          recommendation?: string | null;
          title?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "coaching_insights_commitment_id_fkey";
            columns: ["commitment_id"];
            isOneToOne: false;
            referencedRelation: "commitments";
            referencedColumns: ["id"];
          },
        ];
      };
      commitment_occurrences: {
        Row: {
          actual_duration_minutes: number | null;
          actual_end_at: string | null;
          actual_start_at: string | null;
          commitment_id: string;
          created_at: string;
          estimated_duration_minutes: number | null;
          id: string;
          planned_end_at: string;
          planned_start_at: string;
          rescheduled_from_occurrence_id: string | null;
          status: string;
          updated_at: string;
          user_id: string;
        };
        Insert: {
          actual_duration_minutes?: number | null;
          actual_end_at?: string | null;
          actual_start_at?: string | null;
          commitment_id: string;
          created_at?: string;
          estimated_duration_minutes?: number | null;
          id?: string;
          planned_end_at: string;
          planned_start_at: string;
          rescheduled_from_occurrence_id?: string | null;
          status?: string;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          actual_duration_minutes?: number | null;
          actual_end_at?: string | null;
          actual_start_at?: string | null;
          commitment_id?: string;
          created_at?: string;
          estimated_duration_minutes?: number | null;
          id?: string;
          planned_end_at?: string;
          planned_start_at?: string;
          rescheduled_from_occurrence_id?: string | null;
          status?: string;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "commitment_occurrences_commitment_id_fkey";
            columns: ["commitment_id"];
            isOneToOne: false;
            referencedRelation: "commitments";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "commitment_occurrences_rescheduled_from_occurrence_id_fkey";
            columns: ["rescheduled_from_occurrence_id"];
            isOneToOne: false;
            referencedRelation: "commitment_occurrences";
            referencedColumns: ["id"];
          },
        ];
      };
      commitments: {
        Row: {
          category: string;
          created_at: string;
          description: string | null;
          difficulty_rating: number | null;
          end_date: string | null;
          expected_duration_minutes: number | null;
          frequency_type: string;
          id: string;
          importance_rating: number | null;
          location: string | null;
          minimum_version: string | null;
          preferred_days: Json;
          preferred_time: string | null;
          start_date: string;
          status: string;
          success_definition: string | null;
          target_per_week: number | null;
          title: string;
          updated_at: string;
          user_id: string;
          why_it_matters: string | null;
        };
        Insert: {
          category: string;
          created_at?: string;
          description?: string | null;
          difficulty_rating?: number | null;
          end_date?: string | null;
          expected_duration_minutes?: number | null;
          frequency_type: string;
          id?: string;
          importance_rating?: number | null;
          location?: string | null;
          minimum_version?: string | null;
          preferred_days?: Json;
          preferred_time?: string | null;
          start_date: string;
          status?: string;
          success_definition?: string | null;
          target_per_week?: number | null;
          title: string;
          updated_at?: string;
          user_id: string;
          why_it_matters?: string | null;
        };
        Update: {
          category?: string;
          created_at?: string;
          description?: string | null;
          difficulty_rating?: number | null;
          end_date?: string | null;
          expected_duration_minutes?: number | null;
          frequency_type?: string;
          id?: string;
          importance_rating?: number | null;
          location?: string | null;
          minimum_version?: string | null;
          preferred_days?: Json;
          preferred_time?: string | null;
          start_date?: string;
          status?: string;
          success_definition?: string | null;
          target_per_week?: number | null;
          title?: string;
          updated_at?: string;
          user_id?: string;
          why_it_matters?: string | null;
        };
        Relationships: [];
      };
      experiments: {
        Row: {
          baseline_end: string;
          baseline_start: string;
          commitment_id: string;
          created_at: string;
          experiment_type: string;
          hypothesis: string | null;
          id: string;
          intervention_description: string | null;
          intervention_end: string;
          intervention_start: string;
          outcome_metric: string;
          result_payload: Json;
          status: string;
          title: string;
          updated_at: string;
          user_conclusion: string | null;
          user_id: string;
        };
        Insert: {
          baseline_end: string;
          baseline_start: string;
          commitment_id: string;
          created_at?: string;
          experiment_type: string;
          hypothesis?: string | null;
          id?: string;
          intervention_description?: string | null;
          intervention_end: string;
          intervention_start: string;
          outcome_metric: string;
          result_payload?: Json;
          status?: string;
          title: string;
          updated_at?: string;
          user_conclusion?: string | null;
          user_id: string;
        };
        Update: {
          baseline_end?: string;
          baseline_start?: string;
          commitment_id?: string;
          created_at?: string;
          experiment_type?: string;
          hypothesis?: string | null;
          id?: string;
          intervention_description?: string | null;
          intervention_end?: string;
          intervention_start?: string;
          outcome_metric?: string;
          result_payload?: Json;
          status?: string;
          title?: string;
          updated_at?: string;
          user_conclusion?: string | null;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "experiments_commitment_id_fkey";
            columns: ["commitment_id"];
            isOneToOne: false;
            referencedRelation: "commitments";
            referencedColumns: ["id"];
          },
        ];
      };
      profiles: {
        Row: {
          created_at: string;
          display_name: string | null;
          id: string;
          onboarding_completed: boolean;
          reminder_preferences: Json;
          timezone: string;
          updated_at: string;
          week_start_day: number;
        };
        Insert: {
          created_at?: string;
          display_name?: string | null;
          id: string;
          onboarding_completed?: boolean;
          reminder_preferences?: Json;
          timezone?: string;
          updated_at?: string;
          week_start_day?: number;
        };
        Update: {
          created_at?: string;
          display_name?: string | null;
          id?: string;
          onboarding_completed?: boolean;
          reminder_preferences?: Json;
          timezone?: string;
          updated_at?: string;
          week_start_day?: number;
        };
        Relationships: [];
      };
      weekly_reviews: {
        Row: {
          created_at: string;
          id: string;
          reflection_adjustment: string | null;
          reflection_change: string | null;
          reflection_helped: string | null;
          reflection_hindered: string | null;
          reflection_matters: string | null;
          user_id: string;
          week_start_date: string;
        };
        Insert: {
          created_at?: string;
          id?: string;
          reflection_adjustment?: string | null;
          reflection_change?: string | null;
          reflection_helped?: string | null;
          reflection_hindered?: string | null;
          reflection_matters?: string | null;
          user_id: string;
          week_start_date: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          reflection_adjustment?: string | null;
          reflection_change?: string | null;
          reflection_helped?: string | null;
          reflection_hindered?: string | null;
          reflection_matters?: string | null;
          user_id?: string;
          week_start_date?: string;
        };
        Relationships: [];
      };
    };
    Views: { [_ in never]: never };
    Functions: { [_ in never]: never };
    Enums: { [_ in never]: never };
    CompositeTypes: { [_ in never]: never };
  };
};

type PublicSchema = Database[Extract<keyof Database, "public">];

export type Tables<
  PublicTableNameOrOptions extends
    | keyof (PublicSchema["Tables"] & PublicSchema["Views"])
    | { schema: keyof Database },
  TableName extends PublicTableNameOrOptions extends { schema: keyof Database }
    ? keyof (Database[PublicTableNameOrOptions["schema"]]["Tables"] &
        Database[PublicTableNameOrOptions["schema"]]["Views"])
    : never = never,
> = PublicTableNameOrOptions extends { schema: keyof Database }
  ? (Database[PublicTableNameOrOptions["schema"]]["Tables"] &
      Database[PublicTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R;
    }
    ? R
    : never
  : PublicTableNameOrOptions extends keyof (PublicSchema["Tables"] &
        PublicSchema["Views"])
    ? (PublicSchema["Tables"] &
        PublicSchema["Views"])[PublicTableNameOrOptions] extends {
        Row: infer R;
      }
      ? R
      : never
    : never;

export type TablesInsert<
  PublicTableNameOrOptions extends
    | keyof PublicSchema["Tables"]
    | { schema: keyof Database },
  TableName extends PublicTableNameOrOptions extends { schema: keyof Database }
    ? keyof Database[PublicTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = PublicTableNameOrOptions extends { schema: keyof Database }
  ? Database[PublicTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I;
    }
    ? I
    : never
  : PublicTableNameOrOptions extends keyof PublicSchema["Tables"]
    ? PublicSchema["Tables"][PublicTableNameOrOptions] extends {
        Insert: infer I;
      }
      ? I
      : never
    : never;

export type TablesUpdate<
  PublicTableNameOrOptions extends
    | keyof PublicSchema["Tables"]
    | { schema: keyof Database },
  TableName extends PublicTableNameOrOptions extends { schema: keyof Database }
    ? keyof Database[PublicTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = PublicTableNameOrOptions extends { schema: keyof Database }
  ? Database[PublicTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U;
    }
    ? U
    : never
  : PublicTableNameOrOptions extends keyof PublicSchema["Tables"]
    ? PublicSchema["Tables"][PublicTableNameOrOptions] extends {
        Update: infer U;
      }
      ? U
      : never
    : never;
