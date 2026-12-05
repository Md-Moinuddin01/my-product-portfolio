import { createServerFn } from "@tanstack/react-start";

export type ContactInput = {
  name: string;
  email: string;
  message: string;
};

const CONTACT_TABLES = ["contact_messages", "contacts", "lets%20connect"];

export const submitContactForm = createServerFn({ method: "POST" })
  .validator((data: ContactInput) => data)
  .handler(async ({ data }) => {
    const supabaseUrl =
      process.env["SUPABASE_URL"] ||
      process.env["NEXT_PUBLIC_SUPABASE_URL"] ||
      process.env["VITE_SUPABASE_URL"] ||
      "https://agbwralvlvrufhebtkzj.supabase.co";
    const apiKey =
      process.env["SUPABASE_SECRET_KEY"] ||
      process.env["SUPABASE_PUBLISHABLE_KEY"] ||
      process.env["NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY"] ||
      process.env["VITE_SUPABASE_PUBLISHABLE_KEY"] ||
      "sb_publishable_kvixLhUbRj0A6z28dAXWRw__jDN-qKp";

    const id = `msg_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
    let lastError = "";

    for (const table of CONTACT_TABLES) {
      // Try inserting with dedicated name, email, message columns
      const res = await fetch(`${supabaseUrl}/rest/v1/${table}`, {
        method: "POST",
        headers: {
          apikey: apiKey,
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
          Prefer: "return=minimal",
        },
        body: JSON.stringify({
          id,
          name: data.name.trim(),
          email: data.email.trim(),
          message: data.message.trim(),
        }),
      });

      if (res.ok) {
        return { success: true, table };
      }

      const bodyText = await res.text();
      lastError = bodyText;

      // Fallback if the table only has (id, email, message) without a name column
      if (bodyText.includes("name") && res.status === 400) {
        const resNoName = await fetch(`${supabaseUrl}/rest/v1/${table}`, {
          method: "POST",
          headers: {
            apikey: apiKey,
            Authorization: `Bearer ${apiKey}`,
            "Content-Type": "application/json",
            Prefer: "return=minimal",
          },
          body: JSON.stringify({
            id,
            email: data.email.trim(),
            message: `Name: ${data.name.trim()}\n\n${data.message.trim()}`,
          }),
        });
        if (resNoName.ok) {
          return { success: true, table };
        }
        lastError = await resNoName.text();
      }
    }

    throw new Error(`Supabase insert failed: ${lastError}`);
  });
