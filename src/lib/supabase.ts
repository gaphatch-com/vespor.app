import { createClient } from "@supabase/supabase-js"

// Browser/client-side Supabase client (anon key, subject to RLS).
// Placeholder fallbacks keep the module importable before keys are wired in.
const supabaseUrl =
  process.env.NEXT_PUBLIC_SUPABASE_URL || "http://localhost:54321"
const supabaseAnonKey =
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "public-anon-key"

export const supabase = createClient(supabaseUrl, supabaseAnonKey)
