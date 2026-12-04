import { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  ACHIEVEMENTS,
  BADGES_AND_PASSES,
  CERTIFICATES,
  GITHUB_HIGHLIGHTS,
  PROFILE,
  PROJECTS,
  SKILL_GROUPS,
  STATS,
  TIMELINE,
} from "@/data/portfolio";
import { ArrowUpRight, Bot, Send, Sparkles, X } from "lucide-react";

interface BotLink {
  label: string;
  href: string;
}

interface ChatMessage {
  id: string;
  role: "user" | "bot";
  title?: string;
  text: string;
  bullets?: string[];
  links?: BotLink[];
}

const QUICK_TOPICS = [
  "Full Bio & Education",
  "All Projects",
  "Skills & Tech Stack",
  "Experience & Communities",
  "Certificates & Passes",
  "Contact & Socials",
];

function buildBotReply(rawQuery: string): Omit<ChatMessage, "id" | "role"> {
  const q = rawQuery.trim().toLowerCase();

  // 1. Direct project match
  const matchedProject = PROJECTS.find(
    (p) =>
      q.includes(p.name.toLowerCase()) ||
      p.name
        .toLowerCase()
        .split(/\s+/)
        .filter((w) => w.length > 3)
        .some((w) => q.includes(w)),
  );
  if (matchedProject && !q.includes("all project")) {
    const links: BotLink[] = [{ label: "GitHub Repo", href: matchedProject.github }];
    if (matchedProject.demo !== "#") {
      links.push({ label: "Live Demo", href: matchedProject.demo });
    }
    return {
      title: `${matchedProject.name} · ${matchedProject.category}`,
      text: matchedProject.longDescription || matchedProject.description,
      bullets: [
        ...(matchedProject.features ?? []),
        `Stack: ${matchedProject.stack.join(", ")}`,
        ...(matchedProject.metrics ? [`Metrics: ${matchedProject.metrics}`] : []),
      ],
      links,
    };
  }

  // 2. Full bio / everything / summary
  if (
    q.includes("bio") ||
    q.includes("who") ||
    q.includes("about") ||
    q.includes("everything") ||
    q.includes("detail") ||
    q.includes("education") ||
    q.includes("ggits") ||
    q.includes("college")
  ) {
    return {
      title: `${PROFILE.shortName} (@${PROFILE.handle})`,
      text: `${PROFILE.role} based in ${PROFILE.location}. ${PROFILE.intro}`,
      bullets: [
        `Education: B.Tech in CSE (AI/ML Specialization) at GGITS Jabalpur (2022 — Present)`,
        `Roles: 3× Hackathon Mentor · 1× Competition Judge · Tech Content Creator`,
        `Impact: ${STATS.map((s) => `${s.value}${s.suffix} ${s.label}`).join(" · ")}`,
        `Leadership: Founder & Tech Lead of Ajinava Edge (77+ events) & Co-Lead at Team ILM Tech`,
        `Quote: "${PROFILE.quote}"`,
      ],
      links: [
        { label: "GitHub", href: PROFILE.links.github },
        { label: "LinkedIn", href: PROFILE.links.linkedin },
      ],
    };
  }

  // 3. Projects overview or tech-filtered projects
  if (
    q.includes("project") ||
    q.includes("build") ||
    q.includes("portfolio") ||
    q.includes("work")
  ) {
    return {
      title: `${PROJECTS.length} Documented Projects (80+ Total Built)`,
      text: "MD Moinuddin builds across AI/ML, Web3 security, developer tooling, and full-stack web apps:",
      bullets: PROJECTS.map((p) => `${p.name} [${p.category}] — ${p.stack.slice(0, 3).join(", ")}`),
      links: [{ label: "Explore GitHub", href: PROFILE.links.github }],
    };
  }

  // 4. Skills & Stack
  if (
    q.includes("skill") ||
    q.includes("stack") ||
    q.includes("tech") ||
    q.includes("language") ||
    q.includes("python") ||
    q.includes("react") ||
    q.includes("solidity") ||
    q.includes("web3") ||
    q.includes("ai")
  ) {
    const matchingProjects = PROJECTS.filter(
      (p) =>
        p.stack.some((s) => q.includes(s.toLowerCase())) || p.category.toLowerCase().includes(q),
    );
    return {
      title: "Technical Skills & Stack",
      text:
        matchingProjects.length > 0
          ? `Found ${matchingProjects.length} matching projects plus full skill matrix:`
          : "Core engineering stack across AI/ML, Web3, and full-stack development:",
      bullets: [
        ...SKILL_GROUPS.map((g) => `${g.title}: ${g.items.join(", ")}`),
        `GitHub (@${GITHUB_HIGHLIGHTS.username}): ${GITHUB_HIGHLIGHTS.publicRepos} public repos · ${GITHUB_HIGHLIGHTS.programs.join(", ")}`,
        ...matchingProjects.slice(0, 4).map((p) => `Project: ${p.name} (${p.stack.join(", ")})`),
      ],
      links: [{ label: "GitHub Profile", href: GITHUB_HIGHLIGHTS.url }],
    };
  }

  // 5. Experience, Timeline & Communities
  if (
    q.includes("exp") ||
    q.includes("communit") ||
    q.includes("ajinava") ||
    q.includes("ilm") ||
    q.includes("timeline") ||
    q.includes("achieve") ||
    q.includes("event") ||
    q.includes("hackathon") ||
    q.includes("mentor") ||
    q.includes("judge") ||
    q.includes("creator") ||
    q.includes("content")
  ) {
    return {
      title: "Experience, Mentorship & Communities",
      text: "3× Hackathon Mentor, 1× Competition Judge, Tech Content Creator, Founder of Ajinava Edge & Co-Lead at Team ILM Tech.",
      bullets: [
        ...TIMELINE.map((t) => `${t.period} — ${t.title}: ${t.body}`),
        ...ACHIEVEMENTS.map((a) => `Achievement [${a.category}]: ${a.title}`),
      ],
    };
  }

  // 6. Certificates & VIP Badges
  if (
    q.includes("cert") ||
    q.includes("badge") ||
    q.includes("pass") ||
    q.includes("award") ||
    q.includes("gdg") ||
    q.includes("monad") ||
    q.includes("solana")
  ) {
    return {
      title: `${CERTIFICATES.length} Certificates & ${BADGES_AND_PASSES.length} VIP Passes`,
      text: "Accredited across technical sessions, Web3 ecosystem passes, cultural arts, and state athletics:",
      bullets: [
        ...BADGES_AND_PASSES.map((b) => `[${b.tag}] ${b.title} — ${b.issuer} (${b.year})`),
        ...CERTIFICATES.slice(0, 8).map((c) => `${c.title} — ${c.issuer} (${c.year})`),
        `Plus ${CERTIFICATES.length - 8} more state sports & cultural awards on /certificates.`,
      ],
    };
  }

  // 7. Contact & Socials
  if (
    q.includes("contact") ||
    q.includes("email") ||
    q.includes("social") ||
    q.includes("hire") ||
    q.includes("link") ||
    q.includes("github") ||
    q.includes("linkedin") ||
    q.includes("instagram") ||
    q.includes("telegram") ||
    q.includes("blog")
  ) {
    return {
      title: "Connect with MD Moinuddin",
      text: `Email: ${PROFILE.email} · Location: ${PROFILE.location}`,
      bullets: [
        `Email: ${PROFILE.email}`,
        `Location: ${PROFILE.location}`,
        `Available for AI/ML engineering, Web3 builds, and full-stack product collaborations.`,
      ],
      links: [
        { label: "Email", href: `mailto:${PROFILE.email}` },
        { label: "GitHub", href: PROFILE.links.github },
        { label: "LinkedIn", href: PROFILE.links.linkedin },
        { label: "X / Twitter", href: PROFILE.links.x },
        { label: "Telegram", href: PROFILE.links.telegram },
        { label: "Instagram", href: PROFILE.links.instagram },
        { label: "Blog", href: PROFILE.links.blog },
      ],
    };
  }

  // Default fallback with helpful summary
  return {
    title: "Ask Moin Bot",
    text: `I have all details on ${PROFILE.shortName} — ${PROFILE.role} in ${PROFILE.location}. Try asking about a specific project (like SignSpeak AI or Solana Sentinel), skills, Ajinava Edge, certificates, or contact links.`,
    bullets: [
      `80+ Projects Built · 77+ Developer Events · 2 Communities Built`,
      `B.Tech CSE (AI/ML) at GGITS Jabalpur`,
    ],
  };
}

export function MoinBot() {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: "welcome",
      role: "bot",
      title: "Hi! I'm Moin Bot",
      text: `Ask me anything about ${PROFILE.shortName} — his 80+ projects, AI/ML & Web3 stack, Ajinava Edge community, certificates, or contact links.`,
    },
  ]);
  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (open && listRef.current) {
      listRef.current.scrollTop = listRef.current.scrollHeight;
    }
  }, [messages, open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const sendQuery = (text: string) => {
    const trimmed = text.trim();
    if (!trimmed) return;

    const userMsg: ChatMessage = {
      id: `u_${Date.now()}`,
      role: "user",
      text: trimmed,
    };
    const reply = buildBotReply(trimmed);
    const botMsg: ChatMessage = {
      id: `b_${Date.now() + 1}`,
      role: "bot",
      ...reply,
    };

    setMessages((prev) => [...prev, userMsg, botMsg]);
    setInput("");
  };

  return (
    <>
      {/* Side Floating Trigger Pill on the right edge with popup click spring */}
      <motion.button
        type="button"
        onClick={() => setOpen((v) => !v)}
        whileHover={{ scale: 1.05, y: -2 }}
        whileTap={{ scale: 0.9, y: 2 }}
        transition={{ type: "spring", stiffness: 420, damping: 22 }}
        aria-label={open ? "Close Moin Bot" : "Open Moin Bot with all details of MD Moinuddin"}
        className="fixed right-4 bottom-5 z-50 inline-flex items-center gap-2.5 rounded-full border border-black/10 bg-white/95 p-1.5 pr-4 text-xs font-semibold text-foreground shadow-[0_14px_40px_rgba(17,17,17,0.18)] backdrop-blur-md"
      >
        <span className="relative flex h-9 w-9 items-center justify-center overflow-hidden rounded-full ring-2 ring-[#2558FF]">
          <img
            src="/images/moin-speaker.jpg"
            alt="MD Moinuddin"
            className="h-full w-full object-cover object-top"
          />
          <span className="absolute right-0 bottom-0 h-2.5 w-2.5 rounded-full bg-emerald-500 ring-2 ring-white" />
        </span>
        <span className="flex flex-col items-start leading-tight">
          <span className="flex items-center gap-1">
            <span>Moin Bot</span>
            <Sparkles className="h-3 w-3 text-[#2558FF]" />
          </span>
          <span className="font-mono text-[9px] font-normal uppercase tracking-[0.12em] text-muted-foreground">
            {open ? "Tap to close" : "Tap to pop up"}
          </span>
        </span>
      </motion.button>

      {/* Side AI Popup Drawer springing from bottom-right anchor */}
      <AnimatePresence>
        {open && (
          <motion.aside
            initial={{ opacity: 0, scale: 0.68, y: 36, x: 24 }}
            animate={{ opacity: 1, scale: 1, y: 0, x: 0 }}
            exit={{ opacity: 0, scale: 0.72, y: 28, x: 18 }}
            transition={{ type: "spring", stiffness: 390, damping: 23, mass: 0.75 }}
            style={{ transformOrigin: "bottom right" }}
            aria-label="MD Moinuddin Assistant Bot"
            className="fixed right-4 bottom-20 z-50 flex h-[min(78vh,580px)] w-[min(92vw,400px)] flex-col overflow-hidden rounded-3xl border border-black/10 bg-[#F4F4F0]/98 shadow-[0_30px_80px_rgba(11,14,23,0.32)] backdrop-blur-xl"
          >
            {/* Header */}
            <div className="flex items-center justify-between gap-3 bg-[#111111] px-4 py-3.5 text-white">
              <div className="flex items-center gap-3">
                <img
                  src="/images/moin-speaker.jpg"
                  alt="MD Moinuddin"
                  className="h-9 w-9 rounded-full object-cover object-top ring-2 ring-[#2558FF]"
                />
                <div>
                  <p className="flex items-center gap-1.5 text-sm font-semibold">
                    <span>MD Moinuddin Bot</span>
                    <Bot className="h-3.5 w-3.5 text-[#6991FF]" />
                  </p>
                  <p className="font-mono text-[10px] text-white/65">
                    {PROFILE.location} · Complete Dossier
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close bot"
                className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Messages Area */}
            <div ref={listRef} className="flex-1 space-y-3 overflow-y-auto p-4">
              {messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex flex-col ${msg.role === "user" ? "items-end" : "items-start"}`}
                >
                  <div
                    className={`max-w-[90%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed shadow-sm ${
                      msg.role === "user"
                        ? "bg-[#2558FF] text-white"
                        : "border border-black/8 bg-white text-foreground"
                    }`}
                  >
                    {msg.title && <p className="mb-1 font-semibold text-[#2558FF]">{msg.title}</p>}
                    <p>{msg.text}</p>

                    {msg.bullets && msg.bullets.length > 0 && (
                      <ul className="mt-2 space-y-1 border-t border-black/8 pt-2 text-[11px] text-muted-foreground">
                        {msg.bullets.map((b, i) => (
                          <li key={i} className="flex items-start gap-1.5">
                            <span className="mt-1 h-1 w-1 shrink-0 rounded-full bg-[#2558FF]" />
                            <span>{b}</span>
                          </li>
                        ))}
                      </ul>
                    )}

                    {msg.links && msg.links.length > 0 && (
                      <div className="mt-2.5 flex flex-wrap gap-1.5 pt-1">
                        {msg.links.map((link) => (
                          <a
                            key={link.label}
                            href={link.href}
                            target="_blank"
                            rel="noreferrer noopener"
                            className="inline-flex items-center gap-1 rounded-full bg-[#F4F4F0] px-2.5 py-1 font-mono text-[10px] font-medium text-foreground hover:bg-[#2558FF] hover:text-white transition-colors"
                          >
                            <span>{link.label}</span>
                            <ArrowUpRight className="h-2.5 w-2.5" />
                          </a>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>

            {/* Quick Topic Chips */}
            <div className="flex gap-1.5 overflow-x-auto border-t border-black/8 bg-white/75 px-3 py-2">
              {QUICK_TOPICS.map((topic) => (
                <button
                  key={topic}
                  type="button"
                  onClick={() => sendQuery(topic)}
                  className="shrink-0 rounded-full border border-black/10 bg-white px-2.5 py-1 font-mono text-[10px] text-foreground transition-colors hover:border-[#2558FF] hover:text-[#2558FF]"
                >
                  {topic}
                </button>
              ))}
            </div>

            {/* Input Form */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                sendQuery(input);
              }}
              className="flex items-center gap-2 border-t border-black/8 bg-white p-2.5"
            >
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask about projects, skills, certs, bio..."
                aria-label="Ask Moin Bot"
                className="w-full bg-transparent px-2 text-xs text-foreground outline-none placeholder:text-muted-foreground/70"
              />
              <button
                type="submit"
                aria-label="Send message"
                className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#2558FF] text-white transition-transform hover:scale-105"
              >
                <Send className="h-3.5 w-3.5" />
              </button>
            </form>
          </motion.aside>
        )}
      </AnimatePresence>
    </>
  );
}
