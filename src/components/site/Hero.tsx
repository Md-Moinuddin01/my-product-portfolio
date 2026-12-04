import { useRef } from "react";
import { motion, useScroll, useTransform, useSpring, useReducedMotion } from "motion/react";
import { PROJECTS, PROFILE } from "@/data/portfolio";
import { ProjectPoster } from "./ProjectPoster";

const HERO_PROJECTS = PROJECTS.slice(0, 8);

function HeroSnakeCard({
  project,
  index,
  scrollProgress,
  reducedMotion,
}: {
  project: (typeof PROJECTS)[number];
  index: number;
  scrollProgress: ReturnType<typeof useSpring>;
  reducedMotion: boolean | null;
}) {
  // Staggered phase along the snake spline driven strictly by scrolling.
  // At scroll = 0, every card sits parked in the bottom-left corner (hidden).
  // As scrolling starts, card 0 leads out from the left corner followed by 1..7 like a snake.
  const phase = useTransform(scrollProgress, (p) => p * 1.62 - index * 0.115);

  // Horizontal progression from left corner (-64vw) across center to right exit (+66vw)
  const x = useTransform(phase, (t) => {
    if (t <= 0) return "-66vw";
    return `${-64 + t * 130}vw`;
  });

  // Vertical snake undulation starting from bottom-left corner (+36vh)
  const y = useTransform(phase, (t) => {
    if (t <= 0) return "36vh";
    const baseLift = 34 * (1 - Math.min(t, 1.15)) - Math.max(0, t - 0.85) * 28;
    const snakeWave = Math.sin(t * Math.PI * 2.8) * 18;
    return `${baseLift + snakeWave}vh`;
  });

  // 3D depth surge near the middle of the viewport
  const z = useTransform(phase, (t) => {
    if (t <= 0) return -160;
    const distFromCenter = Math.abs(t - 0.5);
    return Math.max(-140, 175 - distFromCenter * 420);
  });

  // Tangent banking matching the derivative of the snake sine wave
  const rotateZ = useTransform(phase, (t) => {
    if (t <= 0) return -22;
    return Math.cos(t * Math.PI * 2.8) * 20 - 6;
  });

  const rotateY = useTransform(phase, (t) => {
    if (t <= 0) return 32;
    return Math.cos(t * Math.PI * 2.8) * -22 + (0.5 - t) * 20;
  });

  const scale = useTransform(phase, (t) => {
    if (t <= 0) return 0.62;
    const centerBoost = Math.max(0, 1 - Math.abs(t - 0.5) * 1.85);
    return 0.72 + centerBoost * 0.4;
  });

  // Hidden before scrolling starts (t <= 0.01), emerges smoothly from left corner
  const opacity = useTransform(phase, (t) => {
    if (t <= 0.01 || t >= 1.18) return 0;
    if (t < 0.1) return (t - 0.01) / 0.09;
    if (t > 1.0) return Math.max(0, 1 - (t - 1.0) / 0.18);
    return 1;
  });

  const zIndex = useTransform(phase, (t) => {
    const centerBoost = Math.max(0, 1 - Math.abs(t - 0.5) * 2);
    return Math.round(12 + centerBoost * 24);
  });

  if (reducedMotion) {
    return null;
  }

  return (
    <motion.div
      style={{
        x,
        y,
        z,
        rotateY,
        rotateZ,
        scale,
        opacity,
        zIndex,
      }}
      whileHover={{ scale: 1.08, zIndex: 45 }}
      transition={{ type: "spring", stiffness: 250, damping: 24 }}
      className="preserve-3d pointer-events-auto absolute left-1/2 top-1/2 -ml-[115px] -mt-[72px] sm:-ml-[145px] sm:-mt-[90px] w-[230px] sm:w-[290px] aspect-[16/10] overflow-hidden rounded-2xl border border-black/12 bg-white shadow-[0_24px_55px_-14px_rgba(17,17,17,0.3)] will-change-transform"
    >
      <ProjectPoster project={project} compact className="h-full w-full" />
    </motion.div>
  );
}

export function Hero() {
  const containerRef = useRef<HTMLElement>(null);
  const reducedMotion = useReducedMotion();

  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ["start start", "end start"],
  });

  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 78,
    damping: 22,
    mass: 0.65,
  });

  // Big circular portrait transition motion as user scrolls through Hero
  const portraitScale = useTransform(smoothProgress, [0, 0.35, 0.78, 1], [1, 1.1, 0.96, 0.82]);
  const portraitY = useTransform(smoothProgress, [0, 0.4, 0.9], [0, -14, -44]);
  const portraitRotateY = useTransform(smoothProgress, [0, 0.5, 1], [0, 10, -8]);

  const titleOpacity = useTransform(smoothProgress, [0, 0.68, 0.96], [1, 1, 0.12]);
  const titleScale = useTransform(smoothProgress, [0, 0.7, 0.96], [1, 1, 0.93]);
  const titleBlur = useTransform(
    smoothProgress,
    [0, 0.72, 0.96],
    ["blur(0px)", "blur(0px)", "blur(8px)"],
  );

  return (
    <section id="home" ref={containerRef} className="relative min-h-[205vh] bg-background">
      <div className="sticky top-0 flex h-screen w-full flex-col items-center justify-center overflow-hidden px-4 pt-16">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_70%_50%_at_50%_45%,rgba(37,88,255,0.06),transparent_70%)]"
        />

        {/* Editorial Hero with BIG Circular Profile Above Name */}
        <motion.div
          {...(reducedMotion
            ? {}
            : {
                style: {
                  opacity: titleOpacity,
                  scale: titleScale,
                  filter: titleBlur,
                },
              })}
          className="perspective-1400 relative z-20 mx-auto max-w-5xl text-center select-none"
        >
          <div className="mb-4 flex flex-col items-center">
            <motion.div
              initial={reducedMotion ? false : { opacity: 0, scale: 0.72, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              transition={{ type: "spring", stiffness: 200, damping: 20, delay: 0.08 }}
              {...(reducedMotion
                ? {}
                : {
                    style: {
                      scale: portraitScale,
                      y: portraitY,
                      rotateY: portraitRotateY,
                    },
                  })}
              whileHover={{ scale: 1.06 }}
              className="preserve-3d relative mb-4 h-36 w-36 sm:h-48 sm:w-48 overflow-hidden rounded-full border-[3px] border-[#2558FF]/40 bg-white shadow-[0_24px_55px_rgba(37,88,255,0.24)] ring-8 ring-white/85"
            >
              <img
                src="/images/moin-speaker.jpg"
                alt="MD Moinuddin"
                className="h-full w-full object-cover object-top"
              />
            </motion.div>

            <p className="label-mono text-xs tracking-[0.22em] text-foreground/80 font-medium">
              {PROFILE.shortName} · {PROFILE.role}
            </p>
          </div>

          <h1 className="editorial-serif text-[clamp(3rem,8vw,6.8rem)] text-foreground">
            I build <span className="italic text-[#2558FF]">products</span>
            <br />
            people remember.
          </h1>

          <p className="mx-auto mt-4 max-w-md text-xs sm:text-sm text-muted-foreground leading-relaxed">
            AI/ML systems, Web3 security &amp; full-stack craft — scroll down to launch the project
            snake.
          </p>
        </motion.div>

        {/* Scroll-driven Snake Cards (hidden in left corner at scroll=0) */}
        {!reducedMotion && (
          <div className="perspective-1400 pointer-events-none absolute inset-0 z-10 flex items-center justify-center">
            <div className="preserve-3d relative h-full w-full">
              {HERO_PROJECTS.map((project, idx) => (
                <HeroSnakeCard
                  key={project.name}
                  project={project}
                  index={idx}
                  scrollProgress={smoothProgress}
                  reducedMotion={reducedMotion}
                />
              ))}
            </div>
          </div>
        )}

        {/* Bottom Scroll Cue */}
        <div className="absolute inset-x-0 bottom-6 z-30 flex items-center justify-center px-6">
          <a
            href="#work"
            className="flex flex-col items-center gap-1.5 text-muted-foreground transition-colors hover:text-foreground"
          >
            <span className="font-mono text-[9px] uppercase tracking-[0.22em]">
              Scroll to explore
            </span>
            <span className="flex h-5 w-3.5 items-start justify-center rounded-full border border-black/25 p-0.5">
              <motion.span
                {...(reducedMotion ? {} : { animate: { y: [0, 7, 0] } })}
                transition={{ repeat: Infinity, duration: 1.6, ease: "easeInOut" }}
                className="h-1.5 w-1 rounded-full bg-[#2558FF]"
              />
            </span>
          </a>
        </div>
      </div>
    </section>
  );
}
