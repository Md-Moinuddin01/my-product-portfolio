import type { Project } from "@/data/portfolio";

interface PosterTheme {
  bg: string;
  text: string;
  accent: string;
  pattern: "grid" | "split" | "orbital" | "bars" | "editorial" | "terminal" | "wave" | "photo";
  headline: string;
  sub: string;
  image?: string;
}

const POSTER_THEMES: Record<string, PosterTheme> = {
  "SignSpeak AI": {
    bg: "linear-gradient(135deg, #0D1117 0%, #162238 55%, #1D4ED8 100%)",
    text: "#FFFFFF",
    accent: "#60A5FA",
    pattern: "wave",
    headline: "SIGN SPEAK",
    sub: "REAL-TIME ASL VISION",
  },
  "Smart Contract Solidity": {
    bg: "linear-gradient(145deg, #101010 0%, #1D1F24 65%, #2558FF 100%)",
    text: "#F8FAFC",
    accent: "#38BDF8",
    pattern: "terminal",
    headline: "SOLIDITY",
    sub: "ON-CHAIN TOOLKIT",
  },
  "Think AI Prompt": {
    bg: "linear-gradient(135deg, #F5F3EE 0%, #E7E3D8 100%)",
    text: "#111111",
    accent: "#2558FF",
    pattern: "editorial",
    headline: "THINK AI",
    sub: "PROMPT ARCHITECTURE",
  },
  "House Price Predictor": {
    bg: "linear-gradient(135deg, #1E3A2F 0%, #0F241C 100%)",
    text: "#F3F4EF",
    accent: "#A3E635",
    pattern: "bars",
    headline: "VALUATE",
    sub: "ML PRICE ENGINE",
  },
  "Weather Dashboard": {
    bg: "linear-gradient(145deg, #E8EEF9 0%, #C7D8F8 100%)",
    text: "#0F172A",
    accent: "#2558FF",
    pattern: "orbital",
    headline: "24° CLEAR",
    sub: "HYPER-LOCAL RADAR",
  },
  "3D Weather App": {
    bg: "linear-gradient(135deg, #090D16 0%, #192A56 60%, #3B82F6 100%)",
    text: "#FFFFFF",
    accent: "#93C5FD",
    pattern: "orbital",
    headline: "3D SKY",
    sub: "THREE.JS ATMOSPHERE",
  },
  "Smart Traffic Manager": {
    bg: "linear-gradient(135deg, #DC2626 0%, #991B1B 100%)",
    text: "#FFFFFF",
    accent: "#FCA5A5",
    pattern: "grid",
    headline: "NEVER STATIC",
    sub: "ADAPTIVE FLOW AI",
  },
  "Short URL": {
    bg: "linear-gradient(135deg, #FFE838 0%, #F59E0B 100%)",
    text: "#111111",
    accent: "#111111",
    pattern: "split",
    headline: "SHORT/URL",
    sub: "INSTANT SLUG ROUTER",
  },
  "E-Commerce Store": {
    bg: "linear-gradient(135deg, #F4F1EA 0%, #DFD9CE 100%)",
    text: "#141414",
    accent: "#2558FF",
    pattern: "editorial",
    headline: "ATELIER",
    sub: "MODERN STOREFRONT",
  },
  "Habit Tracker": {
    bg: "linear-gradient(135deg, #ECFCCB 0%, #BEF264 100%)",
    text: "#142608",
    accent: "#142608",
    pattern: "bars",
    headline: "STREAKS",
    sub: "DAILY MOMENTUM",
  },
  "Typing with Friend": {
    bg: "linear-gradient(135deg, #18181B 0%, #27272A 100%)",
    text: "#FAFAFA",
    accent: "#F97316",
    pattern: "terminal",
    headline: "120 WPM",
    sub: "LIVE TYPE ARENA",
  },
  "Digital Clock": {
    bg: "linear-gradient(135deg, #09090B 0%, #1E1B4B 100%)",
    text: "#E0E7FF",
    accent: "#6366F1",
    pattern: "split",
    headline: "01:58:04",
    sub: "WORLD CHRONO",
  },
  "Calendar App": {
    bg: "linear-gradient(135deg, #FFF7ED 0%, #FFEDD5 100%)",
    text: "#1C1917",
    accent: "#EA580C",
    pattern: "grid",
    headline: "PLANNER",
    sub: "CHRONO SCHEDULER",
  },
  "Color Picker Tool": {
    bg: "linear-gradient(135deg, #2558FF 0%, #7C3AED 55%, #EC4899 100%)",
    text: "#FFFFFF",
    accent: "#FDE047",
    pattern: "orbital",
    headline: "#2558FF",
    sub: "SPECTRUM STUDIO",
  },
  "Nova Dark Mode Template": {
    bg: "linear-gradient(145deg, #09090B 0%, #18181B 55%, #2558FF 120%)",
    text: "#FFFFFF",
    accent: "#60A5FA",
    pattern: "editorial",
    headline: "NOVA",
    sub: "DARK DESIGN SYSTEM",
  },
  "Solana Sentinel": {
    bg: "linear-gradient(135deg, #0B101D 0%, #11192E 60%, #14F195 150%)",
    text: "#F8FAFC",
    accent: "#14F195",
    pattern: "wave",
    headline: "SENTINEL",
    sub: "SOLANA THREAT GUARD",
  },
  "Web3 Wallet Risk Analyzer": {
    bg: "linear-gradient(135deg, #111827 0%, #1E3A8A 100%)",
    text: "#F9FAFB",
    accent: "#38BDF8",
    pattern: "bars",
    headline: "RISK 0.02",
    sub: "ON-CHAIN FORENSICS",
  },
};

export function ProjectPoster({
  project,
  compact = false,
  className = "",
}: {
  project: Project;
  compact?: boolean;
  className?: string;
}) {
  const theme: PosterTheme = POSTER_THEMES[project.name] ?? {
    bg: "linear-gradient(135deg, #111111 0%, #2558FF 100%)",
    text: "#FFFFFF",
    accent: "#93C5FD",
    pattern: "grid",
    headline: project.name.toUpperCase(),
    sub: project.category.toUpperCase(),
  };

  return (
    <div
      className={`relative overflow-hidden select-none ${className}`}
      style={{ background: theme.bg, color: theme.text }}
    >
      {/* Subtle pattern layer */}
      {theme.pattern === "grid" && (
        <div
          aria-hidden="true"
          className="absolute inset-0 opacity-20"
          style={{
            backgroundImage:
              "linear-gradient(to right, currentColor 1px, transparent 1px), linear-gradient(to bottom, currentColor 1px, transparent 1px)",
            backgroundSize: compact ? "18px 18px" : "28px 28px",
          }}
        />
      )}

      {theme.pattern === "orbital" && (
        <div aria-hidden="true" className="absolute inset-0 flex items-center justify-center">
          <div
            className="h-[130%] w-[75%] rounded-full border border-current opacity-20"
            style={{ transform: "rotate(-18deg)" }}
          />
          <div
            className="absolute h-24 w-24 rounded-full blur-2xl opacity-45"
            style={{ background: theme.accent }}
          />
        </div>
      )}

      {theme.pattern === "wave" && (
        <svg
          aria-hidden="true"
          viewBox="0 0 400 240"
          className="absolute inset-0 h-full w-full opacity-25"
          preserveAspectRatio="none"
        >
          <path d="M0 160 Q 100 90, 200 150 T 400 130 L 400 240 L 0 240 Z" fill={theme.accent} />
          <path
            d="M0 190 Q 120 130, 240 175 T 400 165"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
          />
        </svg>
      )}

      {theme.pattern === "bars" && (
        <div
          aria-hidden="true"
          className="absolute bottom-3 right-4 flex items-end gap-1.5 opacity-30"
        >
          {[36, 58, 42, 76, 62, 88].map((h, i) => (
            <span
              key={i}
              className="w-2 rounded-t-sm"
              style={{ height: `${compact ? h * 0.45 : h * 0.7}px`, background: theme.accent }}
            />
          ))}
        </div>
      )}

      {theme.pattern === "terminal" && (
        <div
          aria-hidden="true"
          className="absolute inset-x-4 bottom-3 rounded-lg border border-current/15 bg-black/25 px-3 py-2 font-mono text-[9px] opacity-75 backdrop-blur-sm"
        >
          <span style={{ color: theme.accent }}>$</span> deploy --verify --prod
        </div>
      )}

      {/* Top mini chrome */}
      <div className="relative z-10 flex h-full flex-col justify-between p-3.5 sm:p-5">
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-current/20 bg-black/10 px-2.5 py-0.5 font-mono text-[9px] tracking-[0.14em] uppercase backdrop-blur-sm">
            <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: theme.accent }} />
            {project.category}
          </span>
          <span className="font-mono text-[9px] opacity-70">{project.status ?? "SHIPPED"}</span>
        </div>

        {/* Bold center typography */}
        <div className="my-auto py-2">
          <p
            className={`font-bold tracking-tighter leading-[0.88] ${
              compact ? "text-xl sm:text-2xl" : "text-3xl sm:text-4xl"
            }`}
          >
            {theme.headline}
          </p>
          <p
            className={`mt-1.5 font-mono uppercase tracking-[0.18em] opacity-80 ${
              compact ? "text-[8px]" : "text-[10px]"
            }`}
            style={{ color: theme.accent }}
          >
            {theme.sub}
          </p>
        </div>

        {/* Bottom stack strip */}
        <div className="flex items-center justify-between gap-2 border-t border-current/15 pt-2">
          <span className="truncate font-mono text-[9px] opacity-75">
            {project.stack.slice(0, 3).join(" · ")}
          </span>
          <span className="shrink-0 font-mono text-[9px] opacity-75">
            {project.metrics ?? "Open Source"}
          </span>
        </div>
      </div>
    </div>
  );
}
