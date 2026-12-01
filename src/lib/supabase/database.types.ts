export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  public: {
    Tables: {
      audit_log: {
        Row: {
          action: string;
          actor_id: string | null;
          id: number;
          new_data: Json | null;
          occurred_at: string;
          old_data: Json | null;
          record_id: string | null;
          table_name: string;
        };
        ComputedFields: never;
        Insert: {
          action: string;
          actor_id?: string | null;
          id?: never;
          new_data?: Json | null;
          occurred_at?: string;
          old_data?: Json | null;
          record_id?: string | null;
          table_name: string;
        };
        Update: {
          action?: string;
          actor_id?: string | null;
          id?: never;
          new_data?: Json | null;
          occurred_at?: string;
          old_data?: Json | null;
          record_id?: string | null;
          table_name?: string;
        };
        Relationships: [];
      };
      fee_payment_months: {
        Row: {
          amount: number;
          member_id: number;
          month: string;
          payment_id: number;
        };
        ComputedFields: never;
        Insert: {
          amount: number;
          member_id: number;
          month: string;
          payment_id: number;
        };
        Update: {
          amount?: number;
          member_id?: number;
          month?: string;
          payment_id?: number;
        };
        Relationships: [
          {
            foreignKeyName: "fee_payment_months_payment_id_member_id_fkey";
            columns: ["payment_id", "member_id"];
            isOneToOne: false;
            referencedRelation: "fee_payments";
            referencedColumns: ["id", "member_id"];
          },
        ];
      };
      fee_payments: {
        Row: {
          created_at: string;
          id: number;
          member_id: number;
          method: string;
          notes: string | null;
          paid_on: string;
          recorded_by: string | null;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          id?: never;
          member_id: number;
          method: string;
          notes?: string | null;
          paid_on: string;
          recorded_by?: string | null;
        };
        Update: {
          created_at?: string;
          id?: never;
          member_id?: number;
          method?: string;
          notes?: string | null;
          paid_on?: string;
          recorded_by?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "fee_payments_member_id_fkey";
            columns: ["member_id"];
            isOneToOne: false;
            referencedRelation: "member_fee_status";
            referencedColumns: ["member_id"];
          },
          {
            foreignKeyName: "fee_payments_member_id_fkey";
            columns: ["member_id"];
            isOneToOne: false;
            referencedRelation: "members";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "fee_payments_method_fkey";
            columns: ["method"];
            isOneToOne: false;
            referencedRelation: "payment_methods";
            referencedColumns: ["code"];
          },
        ];
      };
      fee_rates: {
        Row: {
          monthly_amount: number;
          valid_from: string;
        };
        ComputedFields: never;
        Insert: {
          monthly_amount: number;
          valid_from: string;
        };
        Update: {
          monthly_amount?: number;
          valid_from?: string;
        };
        Relationships: [];
      };
      members: {
        Row: {
          created_at: string;
          email: string | null;
          full_name: string;
          id: number;
          joined_on: string | null;
          left_on: string | null;
          nickname: string | null;
          notes: string | null;
          phone: string | null;
          status: Database["public"]["Enums"]["member_status"];
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          email?: string | null;
          full_name: string;
          id?: never;
          joined_on?: string | null;
          left_on?: string | null;
          nickname?: string | null;
          notes?: string | null;
          phone?: string | null;
          status?: Database["public"]["Enums"]["member_status"];
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          email?: string | null;
          full_name?: string;
          id?: never;
          joined_on?: string | null;
          left_on?: string | null;
          nickname?: string | null;
          notes?: string | null;
          phone?: string | null;
          status?: Database["public"]["Enums"]["member_status"];
          updated_at?: string;
        };
        Relationships: [];
      };
      payment_methods: {
        Row: {
          code: string;
          label: string;
          short_label: string;
          sort_order: number;
        };
        ComputedFields: never;
        Insert: {
          code: string;
          label: string;
          short_label: string;
          sort_order?: number;
        };
        Update: {
          code?: string;
          label?: string;
          short_label?: string;
          sort_order?: number;
        };
        Relationships: [];
      };
      staff_roles: {
        Row: {
          granted_at: string;
          granted_by: string | null;
          role: Database["public"]["Enums"]["staff_role"];
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          granted_at?: string;
          granted_by?: string | null;
          role: Database["public"]["Enums"]["staff_role"];
          user_id: string;
        };
        Update: {
          granted_at?: string;
          granted_by?: string | null;
          role?: Database["public"]["Enums"]["staff_role"];
          user_id?: string;
        };
        Relationships: [];
      };
    };
    Views: {
      member_fee_status: {
        Row: {
          last_paid_month: string | null;
          member_id: number;
          months_behind: number | null;
          paid_through: string | null;
        };
        ComputedFields: never;
        Relationships: [];
      };
    };
    Functions: {
      record_fee_payment: {
        Args: {
          p_first_month: string;
          p_member_id: number;
          p_method: string;
          p_month_count: number;
          p_notes?: string;
          p_paid_on: string;
        };
        Returns: number;
      };
    };
    Enums: {
      member_status: "ativo" | "suspenso" | "saiu";
      staff_role: "admin" | "tesoureiro" | "secretario" | "conselho_fiscal";
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">;

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">];

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R;
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R;
      }
      ? R
      : never
    : never;

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema["Tables"] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I;
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I;
      }
      ? I
      : never
    : never;

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema["Tables"] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U;
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U;
      }
      ? U
      : never
    : never;

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    keyof DefaultSchema["Enums"] | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never;

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    keyof DefaultSchema["CompositeTypes"] | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never;

export const Constants = {
  public: {
    Enums: {
      member_status: ["ativo", "suspenso", "saiu"],
      staff_role: ["admin", "tesoureiro", "secretario", "conselho_fiscal"],
    },
  },
} as const;
