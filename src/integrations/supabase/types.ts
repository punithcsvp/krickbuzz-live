
export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  __InternalSupabase: {
    PostgrestVersion: "17.2"
  }
  public: {
    Tables: {
      balls: {
        Row: {
          ai_commentary: string | null
          ball: number
          batter: string
          bowler: string
          commentary: string
          created_at: string
          innings: number
          legal: boolean
          match_id: string
          over_no: number
          runs: number
          seq: number
          wicket: boolean
        }
        ComputedFields: never
        Insert: {
          ai_commentary?: string | null
          ball: number
          batter: string
          bowler: string
          commentary: string
          created_at?: string
          innings: number
          legal?: boolean
          match_id: string
          over_no: number
          runs: number
          seq: number
          wicket?: boolean
        }
        Update: {
          ai_commentary?: string | null
          ball?: number
          batter?: string
          bowler?: string
          commentary?: string
          created_at?: string
          innings?: number
          legal?: boolean
          match_id?: string
          over_no?: number
          runs?: number
          seq?: number
          wicket?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "balls_match_id_fkey"
            columns: ["match_id"]
            isOneToOne: false
            referencedRelation: "matches"
            referencedColumns: ["id"]
          },
        ]
      }
      chat: {
        Row: {
          created_at: string
          id: string
          match_id: string
          text: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          match_id: string
          text: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          match_id?: string
          text?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "chat_match_id_fkey"
            columns: ["match_id"]
            isOneToOne: false
            referencedRelation: "matches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chat_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      commentary_jobs: {
        Row: {
          lease_id: string | null
          lease_until: string | null
          match_id: string
          seq: number
          status: string
        }
        ComputedFields: never
        Insert: {
          lease_id?: string | null
          lease_until?: string | null
          match_id: string
          seq: number
          status?: string
        }
        Update: {
          lease_id?: string | null
          lease_until?: string | null
          match_id?: string
          seq?: number
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "commentary_jobs_match_id_seq_fkey"
            columns: ["match_id", "seq"]
            isOneToOne: true
            referencedRelation: "balls"
            referencedColumns: ["match_id", "seq"]
          },
        ]
      }
      commentary_settings: {
        Row: {
          enabled: boolean
          id: boolean
          lease_id: string | null
          lease_until: string | null
          pause_reason: string | null
        }
        ComputedFields: never
        Insert: {
          enabled?: boolean
          id?: boolean
          lease_id?: string | null
          lease_until?: string | null
          pause_reason?: string | null
        }
        Update: {
          enabled?: boolean
          id?: boolean
          lease_id?: string | null
          lease_until?: string | null
          pause_reason?: string | null
        }
        Relationships: []
      }
      matches: {
        Row: {
          id: string
          innings: number
          last_ball_at: string | null
          legal_balls: number
          runs: number
          seq: number
          title: string
          wickets: number
        }
        ComputedFields: never
        Insert: {
          id: string
          innings?: number
          last_ball_at?: string | null
          legal_balls?: number
          runs?: number
          seq?: number
          title: string
          wickets?: number
        }
        Update: {
          id?: string
          innings?: number
          last_ball_at?: string | null
          legal_balls?: number
          runs?: number
          seq?: number
          title?: string
          wickets?: number
        }
        Relationships: []
      }
      predictions: {
        Row: {
          baseline_legal_balls: number
          baseline_runs: number
          bucket: string
          created_at: string
          estimated_runs: number | null
          id: string
          innings: number
          match_id: string
          over_no: number
          points: number | null
          settled_at: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          baseline_legal_balls?: number
          baseline_runs?: number
          bucket: string
          created_at?: string
          estimated_runs?: number | null
          id?: string
          innings: number
          match_id: string
          over_no: number
          points?: number | null
          settled_at?: string | null
          user_id: string
        }
        Update: {
          baseline_legal_balls?: number
          baseline_runs?: number
          bucket?: string
          created_at?: string
          estimated_runs?: number | null
          id?: string
          innings?: number
          match_id?: string
          over_no?: number
          points?: number | null
          settled_at?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "predictions_match_id_fkey"
            columns: ["match_id"]
            isOneToOne: false
            referencedRelation: "matches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "predictions_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          id: string
          name: string
        }
        ComputedFields: never
        Insert: {
          id: string
          name: string
        }
        Update: {
          id?: string
          name?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          role?: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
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
      claim_commentary: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      finish_commentary: {
        Args: {
          _error?: string
          _lease: string
          _match: string
          _seq: number
          _text: string
        }
        Returns: boolean
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      match_chat: {
        Args: { _match: string }
        Returns: {
          created_at: string
          id: string
          match_id: string
          name: string
          text: string
        }[]
      }
      match_leaderboard: {
        Args: { _match: string }
        Returns: {
          name: string
          picks: number
          points: number
        }[]
      }
      place_prediction: {
        Args: {
          _bucket: string
          _innings: number
          _match: string
          _over: number
        }
        Returns: {
          baseline_legal_balls: number
          baseline_runs: number
          bucket: string
          created_at: string
          estimated_runs: number | null
          id: string
          innings: number
          match_id: string
          over_no: number
          points: number | null
          settled_at: string | null
          user_id: string
        }
        SetofOptions: {
          from: "*"
          to: "predictions"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      send_chat: {
        Args: { _match: string; _text: string; _user: string }
        Returns: {
          created_at: string
          id: string
          match_id: string
          text: string
          user_id: string
        }
        SetofOptions: {
          from: "*"
          to: "chat"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      settle_match_predictions: {
        Args: {
          _current_legal_balls: number
          _current_runs: number
          _innings: number
          _match: string
        }
        Returns: number
      }
      simulate_ball: {
        Args: { _match?: string }
        Returns: Json
      }
    }
    Enums: {
      app_role: "fan" | "admin"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof DatabaseWithoutInternals, "public">]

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
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][DefaultSchemaTableNameOrOptions]
    : never
