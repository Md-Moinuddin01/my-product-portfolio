import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { PROJECTS, type Project } from "@/data/portfolio";
import { ProjectPoster } from "./ProjectPoster";
import { startSmoothNavigation } from "./Nav";
import { useNavigate } from "@tanstack/react-router";
import { ArrowUpRight, CheckCircle2, Github, Plus, X } from "lucide-react";

const FEATURED_PROJECTS = PROJECTS.slice(0, 12);

export function SelectedWork() {
  const navigate = useNavigate();
  const [activeProject, setActiveProject] = useState<Project | null>(null);
  const [isHovered, setIsHovered] = useState(false);

  useEffect(() => {
    if (!activeProject) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setActiveProject(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [activeProject]);

  return (
    <section className="relative bg-background">
      {/* Smooth Blue-to-Paper Scroll Transition Band */}
      <div className="cobalt-transition-band h-28 sm:h-40 w-full" aria-hidden="true" />

      <div className="mx-auto max-w-[1440px] px-4 pb-10 pt-6 sm:px-8">
        {/* Header Bar */}
        <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end mb-8">
          <div>
            <p className="label-mono mb-2">Portfolio Archive</p>
            <h2 className="text-3xl sm:text-5xl font-medium tracking-tight text-foreground">
              Selected work, <span className="editorial-serif italic">2024—2026</span>
            </h2>
          </div>

          <button
            type="button"
            onClick={() =>
              startSmoothNavigation(() => {
                void navigate({ to: "/projects" });
              })
            }
            className="spring-hover inline-flex items-center gap-1.5 rounded-full bg-[#111111] px-5 py-2.5 text-xs font-medium text-white shadow-sm hover:scale-[1.03] hover:bg-[#2558FF]"
          >
            <span>See all {PROJECTS.length} works</span>
            <ArrowUpRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Single Horizontal Line Slowly Moving Left */}
      <div
        className="relative overflow-hidden pb-16"
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
      >
        <div
          data-paused={isHovered || Boolean(activeProject) ? "true" : "false"}
          className="animate-marquee-slow flex w-max gap-5 px-4 will-change-transform"
        >
          {[...FEATURED_PROJECTS, ...FEATURED_PROJECTS].map((project, idx) => (
            <button
              key={`${project.name}-${idx}`}
              type="button"
              onClick={() => setActiveProject(project)}
              className="group flex w-[290px] sm:w-[330px] shrink-0 flex-col overflow-hidden rounded-2xl border border-black/8 bg-white text-left shadow-[0_6px_24px_rgba(17,17,17,0.05)] transition-all duration-300 hover:-translate-y-1.5 hover:shadow-[0_20px_40px_rgba(17,17,17,0.12)]"
            >
              <div className="aspect-[16/10] w-full overflow-hidden">
                <ProjectPoster
                  project={project}
                  compact
                  className="h-full w-full transition-transform duration-500 group-hover:scale-[1.04]"
                />
              </div>

              <div className="flex w-full items-center justify-between gap-3 px-4 py-3.5">
                <div className="min-w-0">
                  <h3 className="truncate text-sm font-semibold text-foreground">{project.name}</h3>
                  <p className="truncate font-mono text-[10px] uppercase tracking-[0.12em] text-muted-foreground">
                    {project.category}
                  </p>
                </div>
                <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-black/10 text-muted-foreground transition-colors group-hover:border-[#2558FF] group-hover:bg-[#2558FF] group-hover:text-white">
                  <Plus className="h-3.5 w-3.5" />
                </span>
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Morphing Full-View Project Modal */}
      <AnimatePresence>
        {activeProject && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setActiveProject(null)}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4 backdrop-blur-md"
          >
            <motion.div
              initial={{ scale: 0.92, opacity: 0, y: 16 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.92, opacity: 0, y: 12 }}
              transition={{ type: "spring", stiffness: 280, damping: 24 }}
              onClick={(e) => e.stopPropagation()}
              role="dialog"
              aria-modal="true"
              aria-label={activeProject.name}
              className="relative w-full max-w-3xl overflow-hidden rounded-3xl border border-white/15 bg-white shadow-2xl"
            >
              <button
                type="button"
                aria-label="Close project details"
                onClick={() => setActiveProject(null)}
                className="absolute right-4 top-4 z-20 inline-flex h-9 w-9 items-center justify-center rounded-full bg-black/50 text-white backdrop-blur-md transition-colors hover:bg-black/80"
              >
                <X className="h-4 w-4" />
              </button>

              <div className="aspect-[16/8] w-full">
                <ProjectPoster project={activeProject} className="h-full w-full" />
              </div>

              <div className="p-6 sm:p-8">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#2558FF]">
                      {activeProject.category} · {activeProject.status ?? "Shipped"}
                    </p>
                    <h3 className="editorial-serif mt-1 text-4xl text-foreground">
                      {activeProject.name}
                    </h3>
                  </div>

                  <div className="flex items-center gap-2">
                    <a
                      href={activeProject.github}
                      target="_blank"
                      rel="noreferrer noopener"
                      className="inline-flex items-center gap-1.5 rounded-full border border-black/15 px-4 py-2 text-xs font-medium text-foreground transition-colors hover:bg-black/5"
                    >
                      <Github className="h-3.5 w-3.5" />
                      <span>Source Code</span>
                    </a>
                    {activeProject.demo !== "#" && (
                      <a
                        href={activeProject.demo}
                        target="_blank"
                        rel="noreferrer noopener"
                        className="inline-flex items-center gap-1.5 rounded-full bg-[#2558FF] px-4 py-2 text-xs font-medium text-white shadow-md transition-transform hover:scale-[1.03]"
                      >
                        <span>Open Live Demo</span>
                        <ArrowUpRight className="h-3.5 w-3.5" />
                      </a>
                    )}
                  </div>
                </div>

                <p className="mt-4 text-sm leading-relaxed text-muted-foreground">
                  {activeProject.longDescription || activeProject.description}
                </p>

                {activeProject.features && activeProject.features.length > 0 && (
                  <div className="mt-5 grid gap-2 sm:grid-cols-2">
                    {activeProject.features.map((feat) => (
                      <div
                        key={feat}
                        className="flex items-start gap-2 rounded-xl bg-[#F4F4F0] p-3 text-xs text-foreground"
                      >
                        <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#2558FF]" />
                        <span>{feat}</span>
                      </div>
                    ))}
                  </div>
                )}

                <div className="mt-6 flex flex-wrap items-center gap-2 border-t border-black/8 pt-4">
                  {activeProject.stack.map((tech) => (
                    <span
                      key={tech}
                      className="rounded-full border border-black/10 bg-[#F4F4F0] px-3 py-1 font-mono text-[10px] text-foreground"
                    >
                      {tech}
                    </span>
                  ))}
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
