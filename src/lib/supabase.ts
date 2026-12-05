import { createClient } from "@supabase/supabase-js";

const supabaseUrl =
  (typeof import.meta !== "undefined" &&
    (import.meta.env?.["VITE_SUPABASE_URL"] || import.meta.env?.["NEXT_PUBLIC_SUPABASE_URL"])) ||
  (typeof process !== "undefined" &&
    (process.env?.["SUPABASE_URL"] || process.env?.["NEXT_PUBLIC_SUPABASE_URL"])) ||
  "https://agbwralvlvrufhebtkzj.supabase.co";

const supabaseKey =
  (typeof import.meta !== "undefined" &&
    (import.meta.env?.["VITE_SUPABASE_PUBLISHABLE_KEY"] ||
      import.meta.env?.["VITE_SUPABASE_ANON_KEY"] ||
      import.meta.env?.["NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY"])) ||
  (typeof process !== "undefined" &&
    (process.env?.["SUPABASE_PUBLISHABLE_KEY"] ||
      process.env?.["NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY"])) ||
  "sb_publishable_kvixLhUbRj0A6z28dAXWRw__jDN-qKp";

export const supabase = createClient(supabaseUrl, supabaseKey);
