import { useState } from "react";
import { PROFILE } from "@/data/portfolio";
import { submitContactForm } from "@/lib/contact.server";
import { supabase } from "@/lib/supabase";
import { toast } from "sonner";
import { ArrowUpRight, CheckCircle2, Loader2, AlertCircle } from "lucide-react";

type Errors = { name?: string; email?: string; message?: string };

export function Contact() {
  const [form, setForm] = useState({ name: "", email: "", message: "" });
  const [errors, setErrors] = useState<Errors>({});
  const [sent, setSent] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const validate = () => {
    const e: Errors = {};
    if (form.name.trim().length < 2) e.name = "Please enter your name.";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) e.email = "Enter a valid email.";
    if (form.message.trim().length < 5) e.message = "Message must be at least 5 characters.";
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const submit = async (ev: React.FormEvent) => {
    ev.preventDefault();
    if (!validate()) return;

    setIsSubmitting(true);
    setSubmitError(null);

    try {
      const payload = {
        name: form.name.trim(),
        email: form.email.trim(),
        message: form.message.trim(),
      };

      try {
        await submitContactForm({ data: payload });
      } catch (serverErr) {
        // Fallback for static/client-only hosts where TanStack Start server functions aren't running
        const id = `msg_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
        const { error: clientErr } = await supabase
          .from("contact_messages")
          .insert([{ id, ...payload }]);
        if (clientErr) {
          throw serverErr instanceof Error ? serverErr : new Error(clientErr.message);
        }
      }

      setSent(true);
      setForm({ name: "", email: "", message: "" });
      toast.success("Message received!", {
        description: "Your enquiry was saved to Supabase. Moinuddin will reply shortly.",
      });
    } catch (err: unknown) {
      const errMsg =
        err instanceof Error ? err.message : "Failed to send message. Please try again.";
      setSubmitError(errMsg);
      toast.error("Transmission failed", { description: errMsg });
    } finally {
      setIsSubmitting(false);
    }
  };

  const openMailClient = () => {
    const subject = encodeURIComponent(`Project enquiry from ${form.name || "Visitor"}`);
    const body = encodeURIComponent(`${form.message}\n\n— ${form.name} (${form.email})`);
    window.location.href = `mailto:${PROFILE.email}?subject=${subject}&body=${body}`;
  };

  const inputClass =
    "w-full rounded-2xl border border-white/20 bg-white/10 px-4 py-3 text-sm text-white placeholder:text-white/55 backdrop-blur-md outline-none transition-all focus:border-white focus:bg-white/15";

  return (
    <section
      id="contact"
      className="cobalt-aura relative overflow-hidden px-4 py-24 text-white sm:px-8 sm:py-36"
    >
      <div className="mx-auto max-w-2xl text-center">
        <p className="mx-auto max-w-md text-xs leading-relaxed text-white/75 mb-8">
          Engineers notice the craft. Users notice the speed. Let&apos;s build something people
          remember.
        </p>

        {/* Centered Editorial Display matching 00:25 */}
        <h2 className="editorial-serif text-[clamp(3.2rem,8vw,6.2rem)] text-white">
          Let&apos;s build <span className="italic">yours.</span>
        </h2>

        {/* Frosted Cobalt Form */}
        <form onSubmit={submit} noValidate className="mt-10 space-y-4 text-left">
          <div>
            <label
              htmlFor="contact-name"
              className="block font-mono text-[10px] uppercase tracking-[0.16em] text-white/75 mb-1.5"
            >
              Name
            </label>
            <input
              id="contact-name"
              type="text"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="Your name"
              className={inputClass}
            />
            {errors.name && <p className="mt-1 text-xs text-amber-200">{errors.name}</p>}
          </div>

          <div>
            <label
              htmlFor="contact-email"
              className="block font-mono text-[10px] uppercase tracking-[0.16em] text-white/75 mb-1.5"
            >
              Email
            </label>
            <input
              id="contact-email"
              type="email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              placeholder="you@domain.com"
              className={inputClass}
            />
            {errors.email && <p className="mt-1 text-xs text-amber-200">{errors.email}</p>}
          </div>

          <div>
            <label
              htmlFor="contact-message"
              className="block font-mono text-[10px] uppercase tracking-[0.16em] text-white/75 mb-1.5"
            >
              What are we building?
            </label>
            <textarea
              id="contact-message"
              rows={4}
              value={form.message}
              onChange={(e) => setForm({ ...form, message: e.target.value })}
              placeholder="AI product, Web3 dApp, or interactive website..."
              className={inputClass}
            />
            {errors.message && <p className="mt-1 text-xs text-amber-200">{errors.message}</p>}
          </div>

          {submitError && (
            <div className="flex items-start gap-2 rounded-2xl border border-amber-300/40 bg-black/25 p-3 text-xs text-amber-100">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <div>
                <p>{submitError}</p>
                <button
                  type="button"
                  onClick={openMailClient}
                  className="mt-1 underline hover:text-white"
                >
                  Open your email client instead →
                </button>
              </div>
            </div>
          )}

          {sent && (
            <div className="flex items-center gap-2 rounded-2xl border border-emerald-300/40 bg-emerald-500/20 p-3 text-xs text-emerald-50">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <span>Thanks! Your project brief has been received.</span>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <button
              type="submit"
              disabled={isSubmitting}
              className="spring-hover inline-flex items-center gap-2 rounded-full bg-white px-7 py-3 text-xs font-semibold text-[#183BB5] shadow-[0_12px_30px_rgba(0,0,0,0.22)] hover:scale-[1.03] disabled:opacity-60"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  <span>Sending...</span>
                </>
              ) : (
                <>
                  <span>Send brief</span>
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </>
              )}
            </button>

            <a
              href={`mailto:${PROFILE.email}`}
              className="font-mono text-xs text-white/80 underline-offset-4 hover:text-white hover:underline"
            >
              {PROFILE.email}
            </a>
          </div>
        </form>

        {/* Social Links */}
        <div className="mt-12 flex flex-wrap justify-center gap-2">
          {[
            { label: "GitHub", href: PROFILE.links.github },
            { label: "LinkedIn", href: PROFILE.links.linkedin },
            { label: "X", href: PROFILE.links.x },
            { label: "Telegram", href: PROFILE.links.telegram },
            { label: "Instagram", href: PROFILE.links.instagram },
            { label: "Blog", href: PROFILE.links.blog },
          ].map((item) => (
            <a
              key={item.label}
              href={item.href}
              target="_blank"
              rel="noreferrer noopener"
              className="rounded-full border border-white/20 bg-white/10 px-4 py-1.5 text-xs text-white/90 backdrop-blur-sm transition-colors hover:bg-white hover:text-[#183BB5]"
            >
              {item.label}
            </a>
          ))}
        </div>
      </div>
    </section>
  );
}
