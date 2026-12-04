import { useEffect, useRef, useState } from "react";
import {
  motion,
  AnimatePresence,
  useScroll,
  useSpring,
  useTransform,
  useReducedMotion,
} from "motion/react";
import { PROFILE, SKILL_GROUPS, TIMELINE } from "@/data/portfolio";
import { ALL_SNAPSHOTS, type SnapshotItem } from "@/data/snapshots";
import { ChevronLeft, ChevronRight, X } from "lucide-react";

// Split all 176 unique images strictly across 3 rows with ZERO duplicates in any single row
const ROW_1 = ALL_SNAPSHOTS.filter((_, i) => i % 3 === 0); // Clockwise ->
const ROW_2 = ALL_SNAPSHOTS.filter((_, i) => i % 3 === 1); // Anti-clockwise <-
const ROW_3 = ALL_SNAPSHOTS.filter((_, i) => i % 3 === 2); // Anti-clockwise <-

type TabKey = "bio" | "skills" | "community";

function SnapshotMarqueeRow({
  items,
  direction,
  paused,
  onSelect,
}: {
  items: SnapshotItem[];
  direction: "clockwise" | "anticlockwise";
  paused: boolean;
  onSelect: (item: SnapshotItem) => void;
}) {
  const animClass = direction === "clockwise" ? "animate-marquee-right" : "animate-marquee-left";

  return (
    <div className="overflow-hidden py-1.5">
      <div
        data-paused={paused ? "true" : "false"}
        className={`${animClass} flex w-max gap-3.5 will-change-transform`}
      >
        {items.map((item) => (
          <button
            key={item.src}
            type="button"
            onClick={() => onSelect(item)}
            aria-label={`Inspect ${item.label} (stops motion)`}
            className="group relative h-32 w-48 sm:h-40 sm:w-60 shrink-0 cursor-pointer overflow-hidden rounded-2xl border border-white/25 bg-black/25 shadow-lg transition-transform duration-300 hover:scale-[1.04] hover:border-white focus-visible:outline-2 focus-visible:outline-white"
          >
            <img
              src={item.src}
              alt={item.label}
              loading="lazy"
              className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
            />
            <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/25 to-transparent p-2.5 opacity-0 transition-opacity group-hover:opacity-100">
              <p className="truncate font-mono text-[10px] uppercase tracking-[0.12em] text-white">
                {item.label}
              </p>
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}

export function PocketShowcase() {
  const sectionRef = useRef<HTMLElement>(null);
  const reducedMotion = useReducedMotion();
  const [activeTab, setActiveTab] = useState<TabKey>("bio");
  const [selectedSnapshot, setSelectedSnapshot] = useState<SnapshotItem | null>(null);

  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ["start end", "end start"],
  });

  const smoothScroll = useSpring(scrollYProgress, { stiffness: 90, damping: 24 });
  const phoneRotateX = useTransform(smoothScroll, [0.1, 0.5, 0.85], [16, 0, -6]);
  const phoneY = useTransform(smoothScroll, [0.1, 0.5, 0.85], [36, 0, -20]);
  const phoneScale = useTransform(smoothScroll, [0.1, 0.5, 0.85], [0.92, 1, 0.96]);

  const isRowsPaused = Boolean(selectedSnapshot) || Boolean(reducedMotion);

  useEffect(() => {
    if (!selectedSnapshot) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setSelectedSnapshot(null);
      if (e.key === "ArrowRight") {
        const idx = ALL_SNAPSHOTS.findIndex((s) => s.src === selectedSnapshot.src);
        const next = ALL_SNAPSHOTS[(idx + 1) % ALL_SNAPSHOTS.length];
        if (next) setSelectedSnapshot(next);
      }
      if (e.key === "ArrowLeft") {
        const idx = ALL_SNAPSHOTS.findIndex((s) => s.src === selectedSnapshot.src);
        const prev = ALL_SNAPSHOTS[(idx - 1 + ALL_SNAPSHOTS.length) % ALL_SNAPSHOTS.length];
        if (prev) setSelectedSnapshot(prev);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [selectedSnapshot]);

  const stepSnapshot = (dir: 1 | -1) => {
    if (!selectedSnapshot) return;
    const idx = ALL_SNAPSHOTS.findIndex((s) => s.src === selectedSnapshot.src);
    const next = ALL_SNAPSHOTS[(idx + dir + ALL_SNAPSHOTS.length) % ALL_SNAPSHOTS.length];
    if (next) setSelectedSnapshot(next);
  };

  return (
    <section
      ref={sectionRef}
      className="relative overflow-hidden bg-gradient-to-b from-[#F4F4F0] via-[#3A68F7] to-[#1D46D4] py-24 text-white sm:py-32"
    >
      {/* Top Headline */}
      <div className="mx-auto max-w-3xl px-4 text-center">
        <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-foreground/70 mb-3">
          {ALL_SNAPSHOTS.length} Unique Community &amp; Event Snapshots
        </p>
        <h2 className="editorial-serif text-[clamp(2.8rem,6.5vw,5.4rem)] text-[#111111]">
          Every build, in your <span className="italic text-white drop-shadow-sm">pocket.</span>
        </h2>
        <p className="mx-auto mt-3 max-w-md text-xs text-[#111111]/75">
          Click any snapshot to pause the wall and inspect the moment in full detail.
        </p>
      </div>

      {/* 3 Lines of Unique Snapshots (Line 1 Clockwise, Line 2 & 3 Anti-clockwise) + Center 3D Phone */}
      <div className="relative mt-14">
        <div className="relative z-10 space-y-1.5">
          <SnapshotMarqueeRow
            items={ROW_1}
            direction="clockwise"
            paused={isRowsPaused}
            onSelect={setSelectedSnapshot}
          />
          <SnapshotMarqueeRow
            items={ROW_2}
            direction="anticlockwise"
            paused={isRowsPaused}
            onSelect={setSelectedSnapshot}
          />
          <SnapshotMarqueeRow
            items={ROW_3}
            direction="anticlockwise"
            paused={isRowsPaused}
            onSelect={setSelectedSnapshot}
          />
        </div>

        {/* Center 3D Floating Smartphone Mockup */}
        <div className="perspective-1400 pointer-events-none relative z-20 -mt-[430px] sm:-mt-[470px] flex justify-center px-4">
          <motion.div
            {...(reducedMotion
              ? {}
              : {
                  style: {
                    rotateX: phoneRotateX,
                    y: phoneY,
                    scale: phoneScale,
                  },
                })}
            className="pointer-events-auto w-[290px] sm:w-[325px] rounded-[42px] border-[6px] border-[#111111] bg-[#0B0E17] p-3 text-white shadow-[0_40px_90px_rgba(11,14,23,0.65)]"
          >
            <div className="mx-auto mb-3 h-5 w-24 rounded-full bg-black" />

            <div className="rounded-[28px] bg-gradient-to-b from-[#131A2D] to-[#0A0D16] p-4 min-h-[400px] flex flex-col justify-between">
              <div>
                <div className="flex flex-col items-center text-center">
                  <img
                    src="/images/moin-speaker.jpg"
                    alt={PROFILE.shortName}
                    className="h-14 w-14 rounded-full object-cover object-top border-2 border-[#2558FF]/50 shadow-md"
                  />
                  <p className="mt-2 text-sm font-semibold text-white">{PROFILE.shortName}</p>
                  <p className="font-mono text-[10px] text-[#7DA0FF]">@{PROFILE.handle}</p>
                </div>

                <div className="mt-4 grid grid-cols-3 gap-1 rounded-full bg-white/8 p-1 text-[11px]">
                  {(["bio", "skills", "community"] as TabKey[]).map((tab) => (
                    <button
                      key={tab}
                      type="button"
                      onClick={() => setActiveTab(tab)}
                      className={`rounded-full py-1.5 capitalize transition-colors ${
                        activeTab === tab
                          ? "bg-[#2558FF] font-medium text-white"
                          : "text-white/65 hover:text-white"
                      }`}
                    >
                      {tab}
                    </button>
                  ))}
                </div>

                <div className="mt-4 space-y-3 text-xs leading-relaxed text-white/80">
                  {activeTab === "bio" && (
                    <>
                      <p className="font-medium text-white">{PROFILE.role}</p>
                      <p>{PROFILE.intro}</p>
                      <div className="rounded-2xl border border-white/10 bg-white/5 p-3">
                        <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#7DA0FF]">
                          Guiding Principle
                        </p>
                        <p className="mt-1 italic text-white/90">&ldquo;{PROFILE.quote}&rdquo;</p>
                      </div>
                    </>
                  )}

                  {activeTab === "skills" && (
                    <div className="space-y-2">
                      {SKILL_GROUPS.slice(0, 4).map((grp) => (
                        <div
                          key={grp.title}
                          className="rounded-xl border border-white/10 bg-white/5 p-2.5"
                        >
                          <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#7DA0FF]">
                            {grp.title}
                          </p>
                          <p className="mt-1 text-[11px] text-white/85">{grp.items.join(" · ")}</p>
                        </div>
                      ))}
                    </div>
                  )}

                  {activeTab === "community" && (
                    <div className="space-y-2">
                      {TIMELINE.slice(0, 3).map((item) => (
                        <div
                          key={item.title}
                          className="rounded-xl border border-white/10 bg-white/5 p-2.5"
                        >
                          <p className="font-mono text-[9px] text-[#7DA0FF]">{item.period}</p>
                          <p className="mt-0.5 text-[11px] font-semibold text-white">
                            {item.title}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-white/10 pt-3 font-mono text-[10px] text-white/60">
                <span>{PROFILE.location}</span>
                <span className="text-[#4ADE80]">● Available</span>
              </div>
            </div>
          </motion.div>
        </div>
      </div>

      {/* Click-to-Stop Lightbox Modal */}
      <AnimatePresence>
        {selectedSnapshot && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setSelectedSnapshot(null)}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-md"
          >
            <motion.div
              initial={{ scale: 0.92, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.92, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              role="dialog"
              aria-modal="true"
              aria-label={selectedSnapshot.label}
              className="relative max-w-4xl w-full overflow-hidden rounded-3xl border border-white/15 bg-[#0B0E17] p-4 text-white shadow-2xl"
            >
              <div className="mb-3 flex items-center justify-between gap-3 px-1">
                <div>
                  <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#7DA0FF]">
                    Snapshot Paused · Click close to resume wall
                  </p>
                  <p className="text-sm font-semibold">{selectedSnapshot.label}</p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => stepSnapshot(-1)}
                    aria-label="Previous snapshot"
                    className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-white/15 hover:bg-white/10"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => stepSnapshot(1)}
                    aria-label="Next snapshot"
                    className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-white/15 hover:bg-white/10"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedSnapshot(null)}
                    aria-label="Close snapshot and resume"
                    className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-[#2558FF] text-white hover:bg-[#1E4BE0]"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <div className="flex max-h-[75vh] items-center justify-center overflow-hidden rounded-2xl bg-black">
                <img
                  src={selectedSnapshot.src}
                  alt={selectedSnapshot.label}
                  onClick={() => setSelectedSnapshot(null)}
                  className="max-h-[75vh] w-auto cursor-pointer object-contain"
                />
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
