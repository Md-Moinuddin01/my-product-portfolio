import { useRef, useState } from "react";
import { motion, AnimatePresence, useScroll, useSpring, useTransform } from "motion/react";
import { PROJECTS, type Project } from "@/data/portfolio";
import { ProjectPoster } from "./ProjectPoster";
import { ArrowUpRight, Github } from "lucide-react";

const STACK_PROJECTS = PROJECTS.slice(0, 9);
const CATEGORIES = [
  "All",
  "AI / ML",
  "Web3 / Blockchain",
  "AI Systems",
  "Frontend",
  "Product",
  "Full-Stack",
];

export function IdeaStack() {
  const sectionRef = useRef<HTMLElement>(null);
  const [activeCategory, setActiveCategory] = useState<string>("All");
  const [selectedProject, setSelectedProject] = useState<Project>(STACK_PROJECTS[0]!);

  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ["start end", "end start"],
  });

  const smoothScroll = useSpring(scrollYProgress, { stiffness: 90, damping: 24 });
  const stackSpread = useTransform(smoothScroll, [0.1, 0.5, 0.9], [0.65, 1, 1.15]);

  const handleCategorySelect = (cat: string) => {
    setActiveCategory(cat);
    if (cat === "All") {
      setSelectedProject(STACK_PROJECTS[0]!);
      return;
    }
    const match = PROJECTS.find((p) => p.category === cat);
    if (match) {
      setSelectedProject(match);
    }
  };

  return (
    <section
      id="work"
      ref={sectionRef}
      className="relative overflow-hidden bg-background px-4 py-24 sm:px-8 sm:py-32"
    >
      <div className="mx-auto grid max-w-[1440px] items-center gap-12 lg:grid-cols-[0.9fr_1.35fr_0.55fr]">
        {/* Left Editorial Statement (00:06 - 00:13) */}
        <div className="relative z-20">
          <div className="mb-8 flex items-center gap-3 font-mono text-[11px] uppercase tracking-[0.16em] text-muted-foreground">
            <span>01 — 04</span>
            <span className="h-px w-6 bg-black/20" />
            <span>Projects shipped: 80+</span>
          </div>

          <h2 className="editorial-serif text-[clamp(2.6rem,4.6vw,4.2rem)] text-foreground">
            Every project starts as a pile of ideas. I pull out the one that{" "}
            <span className="italic text-[#2558FF]">ships.</span>
          </h2>

          <p className="mt-6 max-w-sm text-sm leading-relaxed text-muted-foreground">
            Select a category or click any card in the 3D stack to pull it out of the archive and
            inspect the live architecture.
          </p>
        </div>

        {/* Center: 3D Diagonal Card Stack + Pulled-Out Spotlight Card */}
        <div className="perspective-1400 relative flex min-h-[430px] sm:min-h-[480px] items-center justify-center">
          {/* 3D Diagonal Receding Stack */}
          <motion.div
            style={{ scale: stackSpread }}
            className="preserve-3d relative h-[360px] w-full max-w-[540px]"
          >
            {STACK_PROJECTS.map((proj, idx) => {
              const isSelected = selectedProject.name === proj.name;
              const matchesCat = activeCategory === "All" || proj.category === activeCategory;

              // Diagonal positions from bottom-left to top-right
              const offsetX = (idx - 4) * 32;
              const offsetY = (4 - idx) * 20;
              const offsetZ = (idx - 4) * -36;

              return (
                <motion.button
                  key={proj.name}
                  type="button"
                  onClick={() => setSelectedProject(proj)}
                  aria-label={`Inspect ${proj.name}`}
                  initial={false}
                  animate={{
                    x: isSelected ? 0 : offsetX,
                    y: isSelected ? 8 : offsetY,
                    z: isSelected ? 120 : offsetZ,
                    rotateY: isSelected ? 0 : -28,
                    rotateX: isSelected ? 0 : 10,
                    rotateZ: isSelected ? 0 : -5,
                    scale: isSelected ? 1.06 : matchesCat ? 0.86 : 0.78,
                    opacity: isSelected ? 1 : matchesCat ? 0.92 : 0.35,
                  }}
                  whileHover={{
                    z: isSelected ? 130 : offsetZ + 45,
                    scale: isSelected ? 1.08 : 0.93,
                  }}
                  transition={{ type: "spring", stiffness: 210, damping: 24 }}
                  style={{ zIndex: isSelected ? 40 : 20 - idx }}
                  className="preserve-3d absolute left-1/2 top-1/2 -ml-[145px] -mt-[95px] sm:-ml-[170px] sm:-mt-[110px] w-[290px] sm:w-[340px] aspect-[16/10] cursor-pointer overflow-hidden rounded-2xl border border-black/12 bg-white text-left shadow-[0_24px_60px_-15px_rgba(17,17,17,0.3)]"
                >
                  <ProjectPoster project={proj} className="h-full w-full" />
                </motion.button>
              );
            })}
          </motion.div>

          {/* Pulled-Out Floating Details Pill underneath active card */}
          <AnimatePresence mode="wait">
            <motion.div
              key={selectedProject.name}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.25 }}
              className="absolute bottom-0 left-1/2 z-50 w-full max-w-[380px] -translate-x-1/2 rounded-2xl border border-black/10 bg-white/95 p-4 shadow-xl backdrop-blur-md"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#2558FF]">
                    {selectedProject.category}
                  </p>
                  <h3 className="mt-0.5 text-base font-semibold text-foreground">
                    {selectedProject.name}
                  </h3>
                </div>
                <div className="flex items-center gap-1.5">
                  <a
                    href={selectedProject.github}
                    target="_blank"
                    rel="noreferrer noopener"
                    aria-label={`${selectedProject.name} GitHub`}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-black/10 text-foreground transition-colors hover:bg-black/5"
                  >
                    <Github className="h-3.5 w-3.5" />
                  </a>
                  {selectedProject.demo !== "#" && (
                    <a
                      href={selectedProject.demo}
                      target="_blank"
                      rel="noreferrer noopener"
                      className="inline-flex items-center gap-1 rounded-full bg-[#2558FF] px-3 py-1.5 text-[11px] font-medium text-white transition-transform hover:scale-[1.03]"
                    >
                      Live <ArrowUpRight className="h-3 w-3" />
                    </a>
                  )}
                </div>
              </div>
              <p className="mt-2 line-clamp-2 text-xs text-muted-foreground leading-relaxed">
                {selectedProject.description}
              </p>
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Right Category Index matching 00:08 - 00:13 */}
        <div className="relative z-20 flex flex-row flex-wrap gap-2 lg:flex-col lg:items-end lg:gap-1.5">
          {CATEGORIES.map((cat) => {
            const active = activeCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => handleCategorySelect(cat)}
                className={`group inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-xs transition-all lg:rounded-none lg:px-0 lg:py-1 ${
                  active
                    ? "bg-[#2558FF]/10 font-semibold text-[#2558FF] lg:bg-transparent"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                <span>{cat}</span>
                <span
                  className={`font-mono text-[10px] transition-opacity ${
                    active ? "opacity-100 text-[#2558FF]" : "opacity-40 group-hover:opacity-80"
                  }`}
                >
                  *
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
