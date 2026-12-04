import { createServerClient, type CookieOptions } from "@supabase/ssr";

const supabaseUrl =
  process.env["NEXT_PUBLIC_SUPABASE_URL"] || "https://blvagvnbapylfjljfiet.supabase.co";
const supabaseKey =
  process.env["NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY"] ||
  "sb_publishable_JemlVsp8JkCtfXXChYjz1A_IZPRSvYa";

// Type-safe cookie store interface compatible with Next.js or generic SSR cookie stores
type CookieStoreLike = {
  getAll: () => Array<{ name: string; value: string }>;
  set?: (name: string, value: string, options?: CookieOptions) => void;
};

export const createClient = (cookieStore: CookieStoreLike) => {
  return createServerClient(supabaseUrl, supabaseKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) =>
            cookieStore.set?.(name, value, options),
          );
        } catch {
          // The `setAll` method was called from a Server Component.
          // This can be ignored if you have middleware refreshing
          // user sessions.
        }
      },
    },
  });
};
