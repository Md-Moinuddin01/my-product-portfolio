import { useEffect, useState } from "react";
import { motion } from "motion/react";
import { toast } from "sonner";
import { MessageSquarePlus, Quote, Send } from "lucide-react";

interface FeedbackItem {
  id: string;
  name: string;
  role?: string;
  message: string;
  createdAt?: string;
}

const INITIAL_FEEDBACK: FeedbackItem[] = [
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

export function CommunityVoices() {
  const [items, setItems] = useState<FeedbackItem[]>(INITIAL_FEEDBACK);
  const [name, setName] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as FeedbackItem[];
        if (Array.isArray(parsed) && parsed.length > 0) {
          setItems([...parsed, ...INITIAL_FEEDBACK]);
        }
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = name.trim();
    const cleanMsg = message.trim();

    if (cleanName.length < 2) {
      setError("Please enter your name.");
      return;
    }
    if (cleanMsg.length < 4) {
      setError("Please write a short feedback message.");
      return;
    }

    setError(null);
    const entry: FeedbackItem = {
      id: `user_${Date.now()}`,
      name: cleanName,
      role: "Community Builder",
      message: cleanMsg,
    };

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
    setName("");
    setMessage("");
    toast.success("Feedback added!", {
      description: `Thank you, ${cleanName}, for sharing your perspective.`,
    });
  };

  return (
    <section
      id="community-voices"
      className="bg-background px-4 py-20 sm:px-8 sm:py-28 border-t border-black/8"
    >
      <div className="mx-auto max-w-[1440px]">
        {/* Section Heading */}
        <div className="mb-12 flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <div className="max-w-2xl">
            <p className="label-mono mb-2">Ecosystem Perspectives</p>
            <h2 className="editorial-serif text-4xl sm:text-6xl text-foreground">
              Community voice &amp;{" "}
              <span className="italic text-[#2558FF]">builder perspectives.</span>
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
              Real feedback from collaborators, hackathon teammates, and clients across the
              developer ecosystem.
            </p>
          </div>
          <p className="font-mono text-xs text-muted-foreground">{items.length} Voices Shared</p>
        </div>

        <div className="grid gap-8 lg:grid-cols-[1.35fr_0.65fr] items-start">
          {/* Feedback Cards Grid */}
          <div className="grid gap-4 sm:grid-cols-2">
            {items.map((item, idx) => (
              <motion.article
                key={item.id}
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.15 }}
                transition={{ duration: 0.35, delay: (idx % 4) * 0.04 }}
                className="flex flex-col justify-between rounded-2xl border border-black/8 bg-white p-6 shadow-[0_6px_24px_rgba(17,17,17,0.04)]"
              >
                <div>
                  <Quote className="mb-3 h-5 w-5 text-[#2558FF]/60" />
                  <p className="text-sm leading-relaxed text-foreground/90">
                    &ldquo;{item.message}&rdquo;
                  </p>
                </div>

                <div className="mt-5 flex items-center gap-3 border-t border-black/8 pt-4">
                  <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#2558FF]/10 font-mono text-xs font-semibold text-[#2558FF]">
                    {item.name.slice(0, 2).toUpperCase()}
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-foreground">{item.name}</p>
                    <p className="truncate font-mono text-[10px] uppercase tracking-[0.12em] text-muted-foreground">
                      {item.role || "Community Builder"}
                    </p>
                  </div>
                </div>
              </motion.article>
            ))}
          </div>

          {/* Simple Name + Message Feedback Form */}
          <form
            onSubmit={handleSubmit}
            noValidate
            className="rounded-3xl border border-black/10 bg-white p-6 shadow-[0_14px_40px_rgba(17,17,17,0.06)]"
          >
            <div className="mb-4 flex items-center gap-2.5">
              <span className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-[#2558FF]/10 text-[#2558FF]">
                <MessageSquarePlus className="h-4 w-4" />
              </span>
              <div>
                <h3 className="text-base font-semibold text-foreground">Add your feedback</h3>
                <p className="text-xs text-muted-foreground">Just fill your name &amp; message</p>
              </div>
            </div>

            <div className="space-y-3.5">
              <div>
                <label
                  htmlFor="voice-name"
                  className="mb-1.5 block font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground"
                >
                  Name
                </label>
                <input
                  id="voice-name"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Your name"
                  className="w-full rounded-xl border border-black/12 bg-[#F4F4F0]/60 px-3.5 py-2.5 text-sm text-foreground outline-none transition-colors focus:border-[#2558FF] focus:bg-white"
                />
              </div>

              <div>
                <label
                  htmlFor="voice-message"
                  className="mb-1.5 block font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground"
                >
                  Message
                </label>
                <textarea
                  id="voice-message"
                  rows={4}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Share your experience collaborating or building together..."
                  className="w-full rounded-xl border border-black/12 bg-[#F4F4F0]/60 px-3.5 py-2.5 text-sm text-foreground outline-none transition-colors focus:border-[#2558FF] focus:bg-white"
                />
              </div>

              {error && <p className="text-xs text-red-600">{error}</p>}

              <button
                type="submit"
                className="spring-hover inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#2558FF] px-5 py-2.5 text-xs font-semibold text-white shadow-md hover:scale-[1.02] hover:bg-[#1E4BE0]"
              >
                <Send className="h-3.5 w-3.5" />
                <span>Post Feedback</span>
              </button>
            </div>
          </form>
        </div>
      </div>
    </section>
  );
}
