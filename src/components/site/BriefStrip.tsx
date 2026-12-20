import { useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { PROJECTS, SKILL_GROUPS, TIMELINE, CERTIFICATES, PROFILE } from "@/data/portfolio";
import { ProjectPoster } from "./ProjectPoster";
import { ArrowRight, Terminal, X } from "lucide-react";

const STRIP_PROJECTS = PROJECTS.slice(0, 7);
const QUICK_PROMPTS = ["projects", "skills", "experience", "certs", "contact"];

function runQuery(raw: string): string {
  const q = raw.trim().toLowerCase();
  if (!q || q === "help") {
    return "Try: 'projects', 'skills', 'experience', 'certs', or 'contact'.";
  }
  if (q.includes("skill") || q.includes("stack") || q.includes("tech")) {
    return SKILL_GROUPS.map((g) => `${g.title}: ${g.items.join(", ")}`).join("  |  ");
  }
  if (q.includes("project") || q.includes("work") || q.includes("build")) {
    return (
      PROJECTS.slice(0, 5)
        .map((p) => `${p.name} (${p.category})`)
        .join(" · ") + ` — plus ${PROJECTS.length - 5} more shipped.`
    );
  }
  if (q.includes("exp") || q.includes("time") || q.includes("work") || q.includes("ajinava")) {
    return TIMELINE.slice(0, 3)
      .map((t) => `${t.period}: ${t.title}`)
      .join("  •  ");
  }
  if (q.includes("cert") || q.includes("award")) {
    return `${CERTIFICATES.length}+ accredited certificates & state awards (${CERTIFICATES.slice(
      0,
      3,
    )
      .map((c) => c.title)
      .join(", ")}...).`;
  }
  if (q.includes("contact") || q.includes("email") || q.includes("hire")) {
    return `Email: ${PROFILE.email} · Location: ${PROFILE.location} · GitHub: ${PROFILE.links.github}`;
  }
  return `${PROFILE.shortName} — ${PROFILE.role} from ${PROFILE.location}. ${PROFILE.intro}`;
}

export function BriefStrip() {
  const [prompt, setPrompt] = useState("");
  const [answer, setAnswer] = useState<string | null>(null);

  const handleAsk = (q: string) => {
    const val = q.trim();
    if (!val) return;
    setPrompt(val);
    setAnswer(runQuery(val));
  };

  return (
    <section className="relative overflow-hidden bg-background py-24 sm:py-32">
      {/* Centered Editorial Headline (00:14 - 00:15) */}
      <div className="mx-auto max-w-3xl px-4 text-center">
        <h2 className="editorial-serif text-[clamp(2.8rem,6.5vw,5.4rem)] text-foreground">
          Built for the brief.
          <br />
          <span className="italic">Tuned</span> for the click.
        </h2>
      </div>

      {/* Panoramic Curved Showcase Strip */}
      <div className="perspective-1400 mx-auto mt-14 max-w-[1560px] px-4">
        <div className="preserve-3d grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-7 sm:gap-4 items-center">
          {STRIP_PROJECTS.map((project, idx) => {
            const centerOffset = idx - 3; // -3 .. +3
            const rotateY = centerOffset * -8;
            const translateZ = -Math.abs(centerOffset) * 18;
            const scale = 1 - Math.abs(centerOffset) * 0.025;

            return (
              <motion.div
                key={project.name}
                initial={{ opacity: 0, y: 24 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.5, delay: idx * 0.05 }}
                whileHover={{ scale: 1.06, rotateY: 0, z: 36 }}
                style={{
                  transform: `perspective(1200px) rotateY(${rotateY}deg) translateZ(${translateZ}px) scale(${scale})`,
                }}
                className="aspect-[4/3] overflow-hidden rounded-xl border border-black/10 bg-white shadow-[0_18px_40px_-15px_rgba(17,17,17,0.2)] transition-shadow hover:shadow-2xl"
              >
                <ProjectPoster project={project} compact className="h-full w-full" />
              </motion.div>
            );
          })}
        </div>
      </div>

      {/* Subcopy + Interactive Search / Prompt Pill matching 00:14 - 00:15 */}
      <div className="mx-auto mt-14 max-w-xl px-4 text-center">
        <p className="text-xs sm:text-sm leading-relaxed text-muted-foreground">
          You bring the problem. I bring the architecture, the UI, and the code — and make every
          interaction feel effortless.
        </p>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleAsk(prompt);
          }}
          className="mt-7 flex items-center gap-2 rounded-full border border-black/12 bg-white p-1.5 pl-4 shadow-[0_10px_30px_rgba(17,17,17,0.08)] focus-within:border-[#2558FF] focus-within:ring-2 focus-within:ring-[#2558FF]/20"
        >
          <Terminal className="h-4 w-4 shrink-0 text-[#2558FF]" />
          <input
            type="text"
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder="Ask about projects, stack, experience..."
            aria-label="Quick portfolio search"
            className="w-full bg-transparent text-xs sm:text-sm text-foreground outline-none placeholder:text-muted-foreground/70"
          />
          <button
            type="submit"
            aria-label="Run query"
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#111111] text-white transition-transform hover:scale-105 hover:bg-[#2558FF]"
          >
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </form>

        <div className="mt-3 flex flex-wrap justify-center gap-1.5">
          {QUICK_PROMPTS.map((chip) => (
            <button
              key={chip}
              type="button"
              onClick={() => handleAsk(chip)}
              className="rounded-full border border-black/8 bg-white/80 px-2.5 py-1 font-mono text-[10px] text-muted-foreground transition-colors hover:border-[#2558FF]/40 hover:text-foreground"
            >
              {chip}
            </button>
          ))}
        </div>

        <AnimatePresence>
          {answer && (
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              className="mt-4 flex items-start justify-between gap-3 rounded-2xl border border-black/10 bg-[#111111] px-4 py-3 text-left text-xs text-white shadow-lg"
            >
              <p className="font-mono leading-relaxed text-white/90">{answer}</p>
              <button
                type="button"
                aria-label="Close query output"
                onClick={() => setAnswer(null)}
                className="shrink-0 rounded-full p-1 text-white/60 hover:bg-white/10 hover:text-white"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </section>
  );
}
