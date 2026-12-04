import { TIMELINE, ACHIEVEMENTS, STATS } from "@/data/portfolio";
import { Link } from "@tanstack/react-router";
import { motion } from "motion/react";
import { ArrowLeft } from "lucide-react";

export function Experience() {
  return (
    <section id="experience" className="mx-auto max-w-[1440px] px-4 py-14 sm:px-8 sm:py-20">
      <div className="mb-12 border-b border-black/10 pb-8">
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-[0.14em] text-muted-foreground hover:text-[#2558FF]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Back to Home</span>
        </Link>
        <h1 className="editorial-serif mt-4 text-5xl sm:text-7xl text-foreground">
          Experience &amp; <span className="italic text-[#2558FF]">milestones</span>
        </h1>
        <p className="mt-3 max-w-xl text-sm text-muted-foreground">
          Education, engineering journey, community leadership, and developer events in order of
          impact.
        </p>
      </div>

      {/* Role Recognition Highlights */}
      <div className="mb-6 flex flex-wrap gap-2.5">
        {["3× Mentor", "1× Judge", "Tech Content Creator"].map((role) => (
          <span
            key={role}
            className="inline-flex items-center gap-2 rounded-full border border-[#2558FF]/25 bg-[#2558FF]/8 px-4 py-1.5 font-mono text-xs font-medium text-[#2558FF]"
          >
            <span className="h-1.5 w-1.5 rounded-full bg-[#2558FF]" />
            {role}
          </span>
        ))}
      </div>

      {/* Stats Strip */}
      <div className="mb-14 grid grid-cols-2 gap-4 lg:grid-cols-4">
        {STATS.map((s) => (
          <div
            key={s.label}
            className="rounded-2xl border border-black/8 bg-white p-6 shadow-[0_4px_18px_rgba(17,17,17,0.04)]"
          >
            <p className="text-4xl sm:text-5xl font-semibold tracking-tight text-foreground">
              {s.value}
              <span className="text-[#2558FF]">{s.suffix}</span>
            </p>
            <p className="mt-2 font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
              {s.label}
            </p>
          </div>
        ))}
      </div>

      {/* Timeline */}
      <div className="mb-16">
        <p className="label-mono mb-6">01 — Timeline</p>
        <ol className="grid gap-6 md:grid-cols-2">
          {TIMELINE.map((t, i) => (
            <motion.li
              key={t.title}
              initial={{ opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.4, delay: (i % 2) * 0.06 }}
              className="rounded-2xl border border-black/8 bg-white p-6 shadow-sm"
            >
              <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#2558FF]">
                {String(i + 1).padStart(2, "0")} — {t.period}
              </p>
              <h2 className="mt-2 text-lg font-semibold text-foreground">{t.title}</h2>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{t.body}</p>
            </motion.li>
          ))}
        </ol>
      </div>

      {/* Achievements */}
      <div>
        <p className="label-mono mb-6">02 — Key Achievements</p>
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {ACHIEVEMENTS.map((a, i) => (
            <motion.article
              key={a.title}
              initial={{ opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.4, delay: i * 0.05 }}
              className="rounded-2xl border border-black/8 bg-white p-6 shadow-sm"
            >
              <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#2558FF]">
                {a.category}
              </p>
              <h3 className="mt-2 text-base font-semibold text-foreground">{a.title}</h3>
              <p className="mt-2 text-xs leading-relaxed text-muted-foreground">{a.body}</p>
            </motion.article>
          ))}
        </div>
      </div>
    </section>
  );
}
