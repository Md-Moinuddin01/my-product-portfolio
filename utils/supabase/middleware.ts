import { createServerClient, type CookieOptions } from "@supabase/ssr";

const supabaseUrl =
  process.env["SUPABASE_URL"] ||
  process.env["NEXT_PUBLIC_SUPABASE_URL"] ||
  "https://agbwralvlvrufhebtkzj.supabase.co";
const supabaseKey =
  process.env["SUPABASE_PUBLISHABLE_KEY"] ||
  process.env["NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY"] ||
  "sb_publishable_kvixLhUbRj0A6z28dAXWRw__jDN-qKp";

type CookieContainer = {
  cookies: {
    getAll: () => Array<{ name: string; value: string }>;
    set: (name: string, value: string, options?: CookieOptions) => void;
  };
};

export const createClient = (request: CookieContainer, responseObj?: CookieContainer) => {
  const supabaseResponse = responseObj;

  const supabase = createServerClient(supabaseUrl, supabaseKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        if (supabaseResponse?.cookies) {
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options),
          );
        }
      },
    },
  });

  return { supabase, response: supabaseResponse };
};
