import { createBrowserClient } from "@supabase/ssr";

const supabaseUrl =
  (typeof import.meta !== "undefined" && import.meta.env?.["VITE_SUPABASE_URL"]) ||
  process.env["NEXT_PUBLIC_SUPABASE_URL"] ||
  "https://agbwralvlvrufhebtkzj.supabase.co";

const supabaseKey =
  (typeof import.meta !== "undefined" && import.meta.env?.["VITE_SUPABASE_PUBLISHABLE_KEY"]) ||
  process.env["NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY"] ||
  "sb_publishable_kvixLhUbRj0A6z28dAXWRw__jDN-qKp";

export const createClient = () => createBrowserClient(supabaseUrl, supabaseKey);
