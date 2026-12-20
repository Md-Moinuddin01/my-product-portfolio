import { createServerFn } from "@tanstack/react-start";

export type CommunityFeedbackInput = {
  id: string;
  name: string;
  contact: string;
  message: string;
};

export type PublicFeedbackRow = {
  id: string;
  name: string;
  role?: string;
  message: string;
  createdAt?: string;
};

function getSupabaseEnv() {
  const supabaseUrl =
    process.env["SUPABASE_URL"] ||
    process.env["NEXT_PUBLIC_SUPABASE_URL"] ||
    process.env["VITE_SUPABASE_URL"] ||
    "https://agbwralvlvrufhebtkzj.supabase.co";
  const secretKey = process.env["SUPABASE_SECRET_KEY"];
  const publicKey =
    process.env["SUPABASE_PUBLISHABLE_KEY"] ||
    process.env["NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY"] ||
    process.env["VITE_SUPABASE_PUBLISHABLE_KEY"] ||
    "sb_publishable_kvixLhUbRj0A6z28dAXWRw__jDN-qKp";
  return { supabaseUrl, secretKey, apiKey: secretKey || publicKey };
}

export const fetchCommunityFeedback = createServerFn({ method: "GET" }).handler(async () => {
  const { supabaseUrl, secretKey, apiKey } = getSupabaseEnv();

  // Prefer direct table query when secret key is available; otherwise read public view
  const targets = secretKey
    ? [
        `${supabaseUrl}/rest/v1/community_feedback?select=id,name,role,message,created_at&order=created_at.desc&limit=50`,
        `${supabaseUrl}/rest/v1/community_feedback_public?select=id,name,role,message,created_at&limit=50`,
      ]
    : [
        `${supabaseUrl}/rest/v1/community_feedback_public?select=id,name,role,message,created_at&limit=50`,
      ];

  for (const endpoint of targets) {
    try {
      const res = await fetch(endpoint, {
        headers: {
          apikey: apiKey,
          Authorization: `Bearer ${apiKey}`,
        },
      });
      if (!res.ok) continue;
      const rows = (await res.json()) as Array<{
        id: string;
        name: string;
        role?: string;
        message: string;
        created_at?: string;
      }>;
      return rows.map<PublicFeedbackRow>((r) => ({
        id: r.id,
        name: r.name,
        role: r.role || "Community Builder",
        message: r.message,
        ...(r.created_at ? { createdAt: r.created_at } : {}),
      }));
    } catch {
      // ignore and try fallback
    }
  }

  return [] as PublicFeedbackRow[];
});

export const submitCommunityFeedback = createServerFn({ method: "POST" })
  .validator((data: CommunityFeedbackInput) => data)
  .handler(async ({ data }) => {
    const { supabaseUrl, apiKey } = getSupabaseEnv();

    const payload = {
      id: data.id,
      name: data.name.trim(),
      contact: data.contact.trim(),
      message: data.message.trim(),
      role: "Community Builder",
    };

    const res = await fetch(`${supabaseUrl}/rest/v1/community_feedback`, {
      method: "POST",
      headers: {
        apikey: apiKey,
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
        Prefer: "return=minimal",
      },
      body: JSON.stringify(payload),
    });

    if (res.ok) {
      return { success: true, table: "community_feedback" };
    }

    const errText = await res.text();

    // If community_feedback table hasn't been created yet, store safely in contact_messages
    if (res.status === 404 || errText.includes("PGRST205")) {
      const fallbackRes = await fetch(`${supabaseUrl}/rest/v1/contact_messages`, {
        method: "POST",
        headers: {
          apikey: apiKey,
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
          Prefer: "return=minimal",
        },
        body: JSON.stringify({
          id: data.id,
          name: data.name.trim(),
          email: data.contact.trim(),
          message: `[Community Voice] ${data.message.trim()}`,
        }),
      });
      if (fallbackRes.ok) {
        return { success: true, table: "contact_messages" };
      }
      const fallbackErr = await fallbackRes.text();
      throw new Error(`Supabase insert failed: ${fallbackErr}`);
    }

    throw new Error(`Supabase insert failed: ${errText}`);
  });
