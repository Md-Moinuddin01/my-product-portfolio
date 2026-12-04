import { useMemo, useState } from "react";
import { motion } from "motion/react";
import { PROJECTS, STATS, type Project } from "@/data/portfolio";
import { ProjectPoster } from "./ProjectPoster";
import { Link } from "@tanstack/react-router";
import { ArrowLeft, ArrowUpRight, CheckCircle2, Github, Search } from "lucide-react";

const ALL_CATEGORIES = ["All", ...Array.from(new Set(PROJECTS.map((p) => p.category)))];

function ProjectRowCard({ project, index }: { project: Project; index: number }) {
  return (
    <motion.article
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{ duration: 0.45, delay: (index % 3) * 0.05 }}
      className="scroll-reveal-card group flex flex-col overflow-hidden rounded-2xl border border-black/8 bg-white shadow-[0_6px_24px_rgba(17,17,17,0.05)] transition-shadow hover:shadow-[0_20px_40px_rgba(17,17,17,0.12)]"
    >
      <div className="aspect-[16/9] w-full overflow-hidden">
        <ProjectPoster
          project={project}
          compact
          className="h-full w-full transition-transform duration-500 group-hover:scale-[1.04]"
        />
      </div>

      <div className="flex flex-1 flex-col justify-between p-5 sm:p-6">
        <div>
          <div className="flex items-center justify-between gap-2">
            <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#2558FF]">
              #{String(index + 1).padStart(2, "0")} · {project.category}
            </span>
            {project.status && (
              <span className="rounded-full bg-[#F4F4F0] px-2.5 py-0.5 font-mono text-[10px] text-muted-foreground">
                {project.status}
              </span>
            )}
          </div>

          <h3 className="editorial-serif mt-2 text-3xl text-foreground">{project.name}</h3>
          <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
            {project.longDescription || project.description}
          </p>

          {project.features && project.features.length > 0 && (
            <ul className="mt-4 space-y-1.5">
              {project.features.slice(0, 3).map((feat) => (
                <li key={feat} className="flex items-start gap-2 text-[11px] text-foreground/80">
                  <CheckCircle2 className="mt-0.5 h-3 w-3 shrink-0 text-[#2558FF]" />
                  <span>{feat}</span>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="mt-5 border-t border-black/8 pt-4">
          <div className="flex flex-wrap gap-1.5 mb-4">
            {project.stack.map((tech) => (
              <span
                key={tech}
                className="rounded-full border border-black/8 bg-[#F4F4F0] px-2.5 py-0.5 font-mono text-[10px] text-foreground/80"
              >
                {tech}
              </span>
            ))}
          </div>

          <div className="flex items-center justify-between gap-2">
            <a
              href={project.github}
              target="_blank"
              rel="noreferrer noopener"
              className="inline-flex items-center gap-1.5 rounded-full border border-black/12 px-3.5 py-1.5 text-xs font-medium text-foreground transition-colors hover:bg-black/5"
            >
              <Github className="h-3.5 w-3.5" />
              <span>Code</span>
            </a>

            {project.demo !== "#" && (
              <a
                href={project.demo}
                target="_blank"
                rel="noreferrer noopener"
                className="inline-flex items-center gap-1 rounded-full bg-[#2558FF] px-3.5 py-1.5 text-xs font-medium text-white transition-transform hover:scale-[1.03]"
              >
                <span>Live Demo</span>
                <ArrowUpRight className="h-3.5 w-3.5" />
              </a>
            )}
          </div>
        </div>
      </div>
    </motion.article>
  );
}

export function ProjectsDetail() {
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return PROJECTS.filter((p) => {
      const catOk = category === "All" || p.category === category;
      if (!catOk) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q) ||
        p.stack.some((s) => s.toLowerCase().includes(q))
      );
    });
  }, [search, category]);

  return (
    <section className="mx-auto max-w-[1440px] px-4 py-14 sm:px-8 sm:py-20">
      <div className="mb-10 flex flex-col justify-between gap-6 border-b border-black/10 pb-8 md:flex-row md:items-end">
        <div>
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-[0.14em] text-muted-foreground hover:text-[#2558FF]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to Home</span>
          </Link>
          <h1 className="editorial-serif mt-4 text-5xl sm:text-7xl text-foreground">
            All <span className="italic text-[#2558FF]">projects</span>
          </h1>
          <p className="mt-3 max-w-xl text-sm text-muted-foreground">
            {PROJECTS.length} documented builds across AI/ML, Web3 security, developer tooling, and
            full-stack applications.
          </p>
        </div>

        <div className="flex flex-wrap gap-6">
          {STATS.slice(0, 3).map((s) => (
            <div key={s.label}>
              <p className="text-2xl sm:text-3xl font-semibold text-foreground">
                {s.value}
                <span className="text-[#2558FF]">{s.suffix}</span>
              </p>
              <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
                {s.label}
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="mb-8 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div className="flex flex-wrap gap-2">
          {ALL_CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors ${
                category === cat
                  ? "bg-[#2558FF] text-white"
                  : "border border-black/10 bg-white text-muted-foreground hover:text-foreground"
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2 rounded-full border border-black/12 bg-white px-3.5 py-2 md:w-72">
          <Search className="h-3.5 w-3.5 text-muted-foreground" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter by stack or name..."
            aria-label="Filter projects"
            className="w-full bg-transparent text-xs outline-none placeholder:text-muted-foreground/70"
          />
        </div>
      </div>

      {/* Grid */}
      <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
        {filtered.map((project, idx) => (
          <ProjectRowCard key={project.name} project={project} index={idx} />
        ))}
      </div>
    </section>
  );
}
