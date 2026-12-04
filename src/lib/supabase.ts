import { createClient } from "@supabase/supabase-js";

const supabaseUrl =
  (typeof import.meta !== "undefined" && import.meta.env?.["VITE_SUPABASE_URL"]) ||
  (typeof process !== "undefined" && process.env?.["NEXT_PUBLIC_SUPABASE_URL"]) ||
  "https://blvagvnbapylfjljfiet.supabase.co";

const supabaseKey =
  (typeof import.meta !== "undefined" &&
    (import.meta.env?.["VITE_SUPABASE_ANON_KEY"] ||
      import.meta.env?.["VITE_SUPABASE_PUBLISHABLE_KEY"])) ||
  (typeof process !== "undefined" && process.env?.["NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY"]) ||
  "sb_publishable_JemlVsp8JkCtfXXChYjz1A_IZPRSvYa";

export const supabase = createClient(supabaseUrl, supabaseKey);
