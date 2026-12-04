import { createServerFn } from "@tanstack/react-start";

export type ContactInput = {
  name: string;
  email: string;
  message: string;
};

export const submitContactForm = createServerFn({ method: "POST" })
  .validator((data: ContactInput) => data)
  .handler(async ({ data }) => {
    const supabaseUrl =
      process.env["SUPABASE_URL"] ||
      process.env["VITE_SUPABASE_URL"] ||
      "https://blvagvnbapylfjljfiet.supabase.co";
    const secretKey =
      process.env["SUPABASE_SECRET_KEY"] ||
      process.env["VITE_SUPABASE_ANON_KEY"] ||
      "sb_publishable_JemlVsp8JkCtfXXChYjz1A_IZPRSvYa";

    const id = `msg_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;

    // Try first with dedicated 'name' column in case the user added it to the table
    try {
      const resWithName = await fetch(`${supabaseUrl}/rest/v1/lets%20connect`, {
        method: "POST",
        headers: {
          apikey: secretKey,
          Authorization: `Bearer ${secretKey}`,
          "Content-Type": "application/json",
          Prefer: "return=minimal",
        },
        body: JSON.stringify({
          id,
          name: data.name,
          email: data.email,
          message: data.message,
        }),
      });

      if (resWithName.ok) {
        return { success: true };
      }
    } catch {
      // Fall through to standard format
    }

    // Fallback: If 'name' column is not in schema, prepend sender name into message
    const formattedMessage = data.name.trim()
      ? `Name: ${data.name.trim()}\n\n${data.message.trim()}`
      : data.message.trim();

    const resFallback = await fetch(`${supabaseUrl}/rest/v1/lets%20connect`, {
      method: "POST",
      headers: {
        apikey: secretKey,
        Authorization: `Bearer ${secretKey}`,
        "Content-Type": "application/json",
        Prefer: "return=minimal",
      },
      body: JSON.stringify({
        id,
        email: data.email,
        message: formattedMessage,
      }),
    });

    if (!resFallback.ok) {
      const errText = await resFallback.text();
      console.error("Supabase insert error:", errText);
      throw new Error(`Failed to save message to Supabase: ${errText}`);
    }

    return { success: true };
  });
