import { useEffect, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { toast } from "sonner";
import {
  fetchCommunityFeedback,
  submitCommunityFeedback,
  type PublicFeedbackRow,
} from "@/lib/community-voices.server";
import { supabase } from "@/lib/supabase";
import { ChevronDown, ChevronUp, Loader2, MessageSquarePlus, Quote, Send } from "lucide-react";

const INITIAL_FEEDBACK: PublicFeedbackRow[] = [
  {
    id: "seed-1",
    name: "Aarav Verma",
    role: "Hackathon Teammate · Web3",
    message:
      "Shipping alongside Moinuddin during 24-hour hackathons is effortless — he turns rough AI and smart contract ideas into clean, demo-ready builds fast.",
  },
  {
    id: "seed-2",
    name: "Ananya Sharma",
    role: "Ajinava Edge Attendee",
    message:
      "His hands-on workshops and mentorship at Ajinava Edge gave dozens of student builders in Jabalpur the confidence to ship their first full-stack and AI projects.",
  },
  {
    id: "seed-3",
    name: "Rohan Patel",
    role: "Product Collaborator",
    message:
      "Sharp eye for UI motion and rock-solid engineering execution. Every detail feels intentional and ships ahead of schedule.",
  },
  {
    id: "seed-4",
    name: "Zaid Khan",
    role: "Team ILM Tech Member",
    message:
      "A true builder-first mentor — always breaks down complex ML pipelines and Web3 tooling into practical steps anyone can apply.",
  },
];

const STORAGE_KEY = "moin_community_voices_v1";

function isValidEmailOrPhone(val: string): boolean {
  const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val);
  const digits = val.replace(/\D/g, "");
  const phoneOk = /^[+\d\s()-]{7,20}$/.test(val) && digits.length >= 7 && digits.length <= 15;
  return emailOk || phoneOk;
}

function mergeFeedbackLists(
  remote: PublicFeedbackRow[],
  local: PublicFeedbackRow[],
): PublicFeedbackRow[] {
  const seen = new Set<string>();
  const out: PublicFeedbackRow[] = [];
  for (const row of [...remote, ...local, ...INITIAL_FEEDBACK]) {
    if (!seen.has(row.id)) {
      seen.add(row.id);
      out.push(row);
    }
  }
  return out;
}

export function CommunityVoices() {
  const reducedMotion = useReducedMotion();
  const [items, setItems] = useState<PublicFeedbackRow[]>(INITIAL_FEEDBACK);
  const [activeIndex, setActiveIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [name, setName] = useState("");
  const [contact, setContact] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Load persisted community feedback from Supabase + local cache
  useEffect(() => {
    let active = true;

    const loadAll = async () => {
      let localRows: PublicFeedbackRow[] = [];
      try {
        const saved = localStorage.getItem(STORAGE_KEY);
        if (saved) {
          const parsed = JSON.parse(saved) as PublicFeedbackRow[];
          if (Array.isArray(parsed)) localRows = parsed;
        }
      } catch {
        // ignore storage errors
      }

      let remoteRows: PublicFeedbackRow[] = [];
      try {
        remoteRows = await fetchCommunityFeedback();
      } catch {
        // Fallback for static hosts: query public view directly with publishable key
        try {
          const { data } = await supabase
            .from("community_feedback_public")
            .select("id, name, role, message, created_at")
            .limit(50);
          if (Array.isArray(data)) {
            remoteRows = data.map((r) => ({
              id: String(r.id),
              name: String(r.name),
              role: r.role ? String(r.role) : "Community Builder",
              message: String(r.message),
            }));
          }
        } catch {
          // ignore if public view isn't created yet
        }
      }

      if (active) {
        setItems(mergeFeedbackLists(remoteRows, localRows));
      }
    };

    void loadAll();
    return () => {
      active = false;
    };
  }, []);

  // Scroll one review up at a time automatically unless hovered or reduced-motion
  useEffect(() => {
    if (reducedMotion || paused || items.length <= 1) return;
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % items.length);
    }, 3600);
    return () => window.clearInterval(timer);
  }, [items.length, paused, reducedMotion]);

  const activeItem = items[activeIndex % items.length] ?? INITIAL_FEEDBACK[0]!;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = name.trim();
    const cleanContact = contact.trim();
    const cleanMsg = message.trim();

    if (cleanName.length < 2) {
      setError("Please enter your name.");
      return;
    }
    if (!isValidEmailOrPhone(cleanContact)) {
      setError("Please enter a valid email or phone number.");
      return;
    }
    if (cleanMsg.length < 4) {
      setError("Please write a short feedback message.");
      return;
    }

    setError(null);
    setIsSubmitting(true);

    const id = `fb_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    const entry: PublicFeedbackRow = {
      id,
      name: cleanName,
      role: "Community Builder",
      message: cleanMsg,
    };

    try {
      try {
        await submitCommunityFeedback({
          data: {
            id,
            name: cleanName,
            contact: cleanContact,
            message: cleanMsg,
          },
        });
      } catch (serverErr) {
        // Static-host fallback: insert directly via publishable Supabase client
        const { error: fbErr } = await supabase.from("community_feedback").insert([
          {
            id,
            name: cleanName,
            contact: cleanContact,
            message: cleanMsg,
            role: "Community Builder",
          },
        ]);
        if (fbErr) {
          const { error: cmErr } = await supabase.from("contact_messages").insert([
            {
              id,
              name: cleanName,
              email: cleanContact,
              message: `[Community Voice] ${cleanMsg}`,
            },
          ]);
          if (cmErr) {
            throw serverErr instanceof Error ? serverErr : new Error(cmErr.message);
          }
        }
      }

      const nextUserItems = [
        entry,
        ...items.filter((i) => !INITIAL_FEEDBACK.some((s) => s.id === i.id)),
      ];
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(nextUserItems));
      } catch {
        // ignore storage quota errors
      }

      setItems([entry, ...items]);
      setActiveIndex(0);
      setName("");
      setContact("");
      setMessage("");
      toast.success("Feedback saved to Supabase!", {
        description: `Thank you, ${cleanName}, for sharing your perspective.`,
      });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Could not save feedback. Please try again.";
      setError(msg);
      toast.error("Failed to save feedback", { description: msg });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <section
      id="community-voices"
      className="bg-background px-4 py-12 sm:px-8 sm:py-16 border-t border-black/8"
    >
      <div className="mx-auto max-w-[1440px]">
        {/* Compact Section Header */}
        <div className="mb-7 flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
          <div className="max-w-2xl">
            <p className="label-mono mb-1.5">Ecosystem Perspectives</p>
            <h2 className="editorial-serif text-3xl sm:text-5xl text-foreground">
              Community voice &amp;{" "}
              <span className="italic text-[#2558FF]">builder perspectives.</span>
            </h2>
            <p className="mt-2 text-xs sm:text-sm text-muted-foreground">
              Real feedback from collaborators, hackathon teammates, and clients across the
              developer ecosystem.
            </p>
          </div>
          <p className="font-mono text-[11px] text-muted-foreground">{items.length} Voices</p>
        </div>

        <div className="grid gap-6 lg:grid-cols-[1.25fr_0.75fr] items-stretch">
          {/* Compact One-by-One Vertical Scrolling Review Stage */}
          <div
            onMouseEnter={() => setPaused(true)}
            onMouseLeave={() => setPaused(false)}
            className="relative flex flex-col justify-between overflow-hidden rounded-2xl border border-black/8 bg-white p-5 sm:p-6 shadow-[0_6px_24px_rgba(17,17,17,0.04)] min-h-[210px]"
          >
            <div className="relative flex-1 overflow-hidden">
              <AnimatePresence mode="wait" initial={false}>
                <motion.article
                  key={activeItem.id}
                  initial={reducedMotion ? { opacity: 0 } : { opacity: 0, y: 42 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={reducedMotion ? { opacity: 0 } : { opacity: 0, y: -42 }}
                  transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
                  className="flex h-full flex-col justify-between"
                >
                  <div className="flex items-start gap-3">
                    <Quote className="mt-0.5 h-5 w-5 shrink-0 text-[#2558FF]/65" />
                    <p className="text-sm sm:text-base leading-relaxed text-foreground/90">
                      &ldquo;{activeItem.message}&rdquo;
                    </p>
                  </div>

                  <div className="mt-4 flex items-center justify-between gap-3 border-t border-black/8 pt-3.5">
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#2558FF]/10 font-mono text-xs font-semibold text-[#2558FF]">
                        {activeItem.name.slice(0, 2).toUpperCase()}
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-foreground">
                          {activeItem.name}
                        </p>
                        <p className="truncate font-mono text-[10px] uppercase tracking-[0.12em] text-muted-foreground">
                          {activeItem.role || "Community Builder"}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        aria-label="Previous review"
                        onClick={() =>
                          setActiveIndex((prev) => (prev - 1 + items.length) % items.length)
                        }
                        className="inline-flex h-7 w-7 items-center justify-center rounded-full border border-black/10 text-muted-foreground hover:border-[#2558FF] hover:text-[#2558FF]"
                      >
                        <ChevronUp className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        aria-label="Next review"
                        onClick={() => setActiveIndex((prev) => (prev + 1) % items.length)}
                        className="inline-flex h-7 w-7 items-center justify-center rounded-full border border-black/10 text-muted-foreground hover:border-[#2558FF] hover:text-[#2558FF]"
                      >
                        <ChevronDown className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </motion.article>
              </AnimatePresence>
            </div>
          </div>

          {/* Compact Name + Email/Phone + Message Feedback Form */}
          <form
            onSubmit={handleSubmit}
            noValidate
            className="flex flex-col justify-between rounded-2xl border border-black/10 bg-white p-4 sm:p-5 shadow-[0_8px_28px_rgba(17,17,17,0.05)]"
          >
            <div className="mb-3 flex items-center gap-2">
              <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-[#2558FF]/10 text-[#2558FF]">
                <MessageSquarePlus className="h-3.5 w-3.5" />
              </span>
              <h3 className="text-sm font-semibold text-foreground">Add your feedback</h3>
            </div>

            <div className="space-y-2.5">
              <div className="grid gap-2 sm:grid-cols-2">
                <input
                  id="voice-name"
                  type="text"
                  aria-label="Your name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Your name"
                  className="w-full rounded-xl border border-black/12 bg-[#F4F4F0]/60 px-3 py-2 text-xs sm:text-sm text-foreground outline-none transition-colors focus:border-[#2558FF] focus:bg-white"
                />

                <input
                  id="voice-contact"
                  type="text"
                  aria-label="Email or phone number"
                  value={contact}
                  onChange={(e) => setContact(e.target.value)}
                  placeholder="Email or phone number"
                  className="w-full rounded-xl border border-black/12 bg-[#F4F4F0]/60 px-3 py-2 text-xs sm:text-sm text-foreground outline-none transition-colors focus:border-[#2558FF] focus:bg-white"
                />
              </div>

              <textarea
                id="voice-message"
                rows={2}
                aria-label="Your feedback message"
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Write a quick review..."
                className="w-full rounded-xl border border-black/12 bg-[#F4F4F0]/60 px-3 py-2 text-xs sm:text-sm text-foreground outline-none transition-colors focus:border-[#2558FF] focus:bg-white"
              />

              {error && <p className="text-[11px] text-red-600">{error}</p>}

              <button
                type="submit"
                disabled={isSubmitting}
                className="spring-hover inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#2558FF] px-4 py-2 text-xs font-semibold text-white shadow-sm hover:scale-[1.01] hover:bg-[#1E4BE0] disabled:opacity-60"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    <span>Saving...</span>
                  </>
                ) : (
                  <>
                    <Send className="h-3.5 w-3.5" />
                    <span>Post Feedback</span>
                  </>
                )}
              </button>
            </div>
          </form>
        </div>
      </div>
    </section>
  );
}
