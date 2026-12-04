import { motion } from "motion/react";
import { GITHUB_HIGHLIGHTS, SKILL_GROUPS } from "@/data/portfolio";
import { ArrowUpRight, Code2, Github, Layers } from "lucide-react";

export function TechStack() {
  const maxLang = Math.max(...GITHUB_HIGHLIGHTS.languages.map((l) => l.count));

  return (
    <section
      id="skills"
      className="bg-background px-4 py-16 sm:px-8 sm:py-24 border-t border-black/8"
    >
      <div className="mx-auto max-w-[1440px]">
        {/* Header with GitHub Profile Pill */}
        <div className="mb-12 flex flex-col items-start justify-between gap-6 md:flex-row md:items-end">
          <div>
            <p className="label-mono mb-2">Engineering Arsenal</p>
            <h2 className="editorial-serif text-4xl sm:text-6xl text-foreground">
              Tech Stack &amp; <span className="italic text-[#2558FF]">Open Source</span>
            </h2>
            <p className="mt-3 max-w-xl text-sm text-muted-foreground">{GITHUB_HIGHLIGHTS.bio}</p>
          </div>

          <a
            href={GITHUB_HIGHLIGHTS.url}
            target="_blank"
            rel="noreferrer noopener"
            className="spring-hover inline-flex items-center gap-3 rounded-full border border-black/12 bg-white px-5 py-2.5 text-xs font-medium text-foreground shadow-sm hover:scale-[1.03] hover:border-[#2558FF]"
          >
            <Github className="h-4 w-4 text-[#2558FF]" />
            <span>@{GITHUB_HIGHLIGHTS.username}</span>
            <span className="rounded-full bg-[#2558FF]/10 px-2.5 py-0.5 font-mono text-[10px] text-[#2558FF]">
              {GITHUB_HIGHLIGHTS.publicRepos} Repos
            </span>
            <ArrowUpRight className="h-3.5 w-3.5 text-muted-foreground" />
          </a>
        </div>

        {/* Open-Source Program Badges + Language Distribution */}
        <div className="mb-10 grid gap-6 lg:grid-cols-[1.15fr_0.85fr]">
          {/* Skill Groups Matrix */}
          <div className="grid gap-4 sm:grid-cols-2">
            {SKILL_GROUPS.map((grp, idx) => (
              <motion.div
                key={grp.title}
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.4, delay: idx * 0.04 }}
                className={`rounded-2xl border border-black/8 bg-white p-5 shadow-sm ${
                  idx === SKILL_GROUPS.length - 1 ? "sm:col-span-2" : ""
                }`}
              >
                <div className="mb-3 flex items-center justify-between">
                  <span className="inline-flex items-center gap-2 text-sm font-semibold text-foreground">
                    <Layers className="h-3.5 w-3.5 text-[#2558FF]" />
                    {grp.title}
                  </span>
                  <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
                    {grp.tag}
                  </span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {grp.items.map((item) => (
                    <span
                      key={item}
                      className="rounded-full border border-black/8 bg-[#F4F4F0] px-3 py-1 text-xs text-foreground"
                    >
                      {item}
                    </span>
                  ))}
                </div>
              </motion.div>
            ))}
          </div>

          {/* GitHub Language Breakdown & Programs */}
          <div className="flex flex-col justify-between rounded-2xl border border-black/8 bg-[#111111] p-6 text-white shadow-lg">
            <div>
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.16em] text-white/65">
                  <Code2 className="h-3.5 w-3.5 text-[#6991FF]" />
                  GitHub Stack Distribution
                </span>
                <span className="font-mono text-[11px] text-[#6991FF]">
                  {GITHUB_HIGHLIGHTS.publicRepos} Public Repos
                </span>
              </div>

              <div className="mt-5 space-y-3.5">
                {GITHUB_HIGHLIGHTS.languages.map((lang) => {
                  const pct = Math.round((lang.count / maxLang) * 100);
                  return (
                    <div key={lang.name}>
                      <div className="mb-1 flex items-center justify-between text-xs">
                        <span className="font-medium text-white/90">{lang.name}</span>
                        <span className="font-mono text-[10px] text-white/60">
                          {lang.count} repos
                        </span>
                      </div>
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                        <motion.div
                          initial={{ width: 0 }}
                          whileInView={{ width: `${pct}%` }}
                          viewport={{ once: true }}
                          transition={{ duration: 0.7, ease: "easeOut" }}
                          className="h-full rounded-full"
                          style={{ backgroundColor: lang.color }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="mt-6 flex flex-wrap gap-2 border-t border-white/12 pt-5">
              {GITHUB_HIGHLIGHTS.programs.map((prog) => (
                <span
                  key={prog}
                  className="rounded-full border border-white/15 bg-white/8 px-3 py-1 font-mono text-[10px] text-white/90"
                >
                  {prog}
                </span>
              ))}
            </div>
          </div>
        </div>

        {/* Notable GitHub Repositories Row */}
        <div>
          <p className="label-mono mb-4">Featured GitHub Repositories</p>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {GITHUB_HIGHLIGHTS.notableRepos.map((repo) => (
              <a
                key={repo.name}
                href={repo.url}
                target="_blank"
                rel="noreferrer noopener"
                className="group flex flex-col justify-between rounded-2xl border border-black/8 bg-white p-5 shadow-sm transition-all hover:-translate-y-1 hover:border-[#2558FF]/40 hover:shadow-md"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#2558FF]">
                      {repo.lang}
                    </span>
                    <ArrowUpRight className="h-3.5 w-3.5 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#2558FF]" />
                  </div>
                  <h3 className="mt-2 text-base font-semibold text-foreground group-hover:text-[#2558FF]">
                    {repo.name}
                  </h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
                    {repo.desc}
                  </p>
                </div>
              </a>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
