import { useRef } from "react";
import { motion, useScroll, useSpring, useTransform, useReducedMotion } from "motion/react";
import { PROJECTS, STATS } from "@/data/portfolio";
import { ProjectPoster } from "./ProjectPoster";

const ORBIT_PROJECTS = PROJECTS.slice(0, 8);

export function OrbitalSpeed() {
  const sectionRef = useRef<HTMLElement>(null);
  const reducedMotion = useReducedMotion();

  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ["start end", "end start"],
  });

  const smoothScroll = useSpring(scrollYProgress, { stiffness: 80, damping: 24 });
  const scrollRotation = useTransform(smoothScroll, [0, 1], [-45, 75]);

  return (
    <section
      ref={sectionRef}
      className="relative overflow-hidden bg-[#0A0D16] px-4 py-24 text-white sm:px-8 sm:py-36"
    >
      {/* Ambient Cobalt Glow behind 3D Orbit */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 top-1/2 h-[540px] w-[540px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(circle,rgba(56,108,255,0.48)_0%,rgba(37,88,255,0.18)_45%,transparent_72%)] blur-2xl"
      />

      <div className="relative z-10 mx-auto grid max-w-[1440px] items-center gap-12 lg:grid-cols-[0.9fr_1.3fr_0.5fr]">
        {/* Left Bold Statement */}
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-white/45 mb-5">
            Execution Velocity
          </p>
          <h2 className="text-3xl sm:text-4xl lg:text-[2.65rem] font-medium tracking-tight leading-[1.12] text-white/90">
            Speed is a feature. Most builders take months. I ship in{" "}
            <span className="text-[#6991FF] font-semibold">weeks</span> — strategy, AI, Web3 and
            code moving in one direction: toward your users.
          </h2>
        </div>

        {/* Center 3D Orbital Ring around Luminous Cobalt Sphere */}
        <div className="relative flex min-h-[380px] sm:min-h-[440px] items-center justify-center">
          <div
            aria-hidden="true"
            className="absolute h-44 w-44 sm:h-52 sm:w-52 rounded-full bg-[radial-gradient(circle_at_35%_30%,#88A9FF_0%,#2558FF_48%,#0E1D5E_100%)] shadow-[0_0_90px_rgba(61,107,255,0.65),inset_0_0_25px_rgba(255,255,255,0.3)]"
          />

          <div className="perspective-1400 relative h-[320px] w-[320px] sm:h-[420px] sm:w-[420px] flex items-center justify-center">
            <motion.div
              style={{
                rotateX: 64,
                rotateZ: -10,
                rotateY: reducedMotion ? 0 : scrollRotation,
                transformStyle: "preserve-3d",
              }}
              {...(reducedMotion ? {} : { animate: { rotateZ: [-10, 350] } })}
              transition={{
                repeat: Infinity,
                duration: 28,
                ease: "linear",
              }}
              className="preserve-3d relative h-full w-full"
            >
              {ORBIT_PROJECTS.map((proj, idx) => {
                const angle = (idx / ORBIT_PROJECTS.length) * 360;
                const radius = 210;

                return (
                  <div
                    key={proj.name}
                    style={{
                      transform: `rotateZ(${angle}deg) translateY(-${radius}px) rotateX(-78deg)`,
                    }}
                    className="preserve-3d absolute left-1/2 top-1/2 -ml-[72px] -mt-[46px] sm:-ml-[84px] sm:-mt-[54px] w-[144px] sm:w-[168px] aspect-[16/10] overflow-hidden rounded-xl border border-white/20 bg-black shadow-[0_20px_40px_rgba(0,0,0,0.6)]"
                  >
                    <ProjectPoster project={proj} compact className="h-full w-full" />
                  </div>
                );
              })}
            </motion.div>
          </div>
        </div>

        {/* Right Metrics Stack */}
        <div className="grid grid-cols-2 gap-6 lg:grid-cols-1 lg:gap-8 lg:text-right">
          {STATS.map((stat) => (
            <div key={stat.label} className="border-t border-white/12 pt-4 lg:border-t-0 lg:pt-0">
              <p className="text-3xl sm:text-4xl font-semibold tracking-tight text-white">
                {stat.value}
                <span className="text-[#6991FF]">{stat.suffix}</span>
              </p>
              <p className="mt-1 font-mono text-[10px] uppercase tracking-[0.16em] text-white/55">
                {stat.label}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
