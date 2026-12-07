// Generated from the live schema with the Supabase connector (generate_typescript_types),
// 2026-12-07. Helper generics trimmed. Regenerate after any migration.

export type Database = {
  __InternalSupabase: {
    PostgrestVersion: "17.1";
  };
  public: {
    Tables: {
      bookings: {
        Row: {
          chat_id: string | null;
          created_at: string;
          currency: string;
          customer_email: string | null;
          customer_name: string;
          customer_phone: string;
          experience_slug: string;
          id: string;
          jump_date: string;
          notes: string | null;
          option_id: string;
          option_name: string;
          people: number;
          status: string;
          total_price: number;
          unit_price: number;
        };
        Insert: {
          chat_id?: string | null;
          created_at?: string;
          currency: string;
          customer_email?: string | null;
          customer_name: string;
          customer_phone: string;
          experience_slug: string;
          id?: string;
          jump_date: string;
          notes?: string | null;
          option_id: string;
          option_name: string;
          people: number;
          status?: string;
          total_price: number;
          unit_price: number;
        };
        Update: Partial<Database["public"]["Tables"]["bookings"]["Insert"]>;
        Relationships: [];
      };
      callback_requests: {
        Row: {
          chat_id: string | null;
          created_at: string;
          experience_slug: string | null;
          id: string;
          name: string;
          phone: string;
          reason: string;
          status: string;
          topic: string | null;
        };
        Insert: {
          chat_id?: string | null;
          created_at?: string;
          experience_slug?: string | null;
          id?: string;
          name: string;
          phone: string;
          reason?: string;
          status?: string;
          topic?: string | null;
        };
        Update: Partial<Database["public"]["Tables"]["callback_requests"]["Insert"]>;
        Relationships: [];
      };
    };
    Views: { [_ in never]: never };
    Functions: { [_ in never]: never };
    Enums: { [_ in never]: never };
    CompositeTypes: { [_ in never]: never };
  };
};
