import { motion } from "motion/react";
import { GITHUB_HIGHLIGHTS, SKILL_GROUPS } from "@/data/portfolio";
import { ArrowUpRight, Code2, Github, Layers } from "lucide-react";
import type { ReactNode } from "react";

function TechLogoMark({ name }: { name: string }) {
  const k = name.toLowerCase();

  const wrap = (bg: string, fg: string, svg: ReactNode) => (
    <span
      title={name}
      aria-label={name}
      className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-black/8 shadow-xs transition-transform duration-200 hover:scale-110"
      style={{ backgroundColor: bg, color: fg }}
    >
      {svg}
    </span>
  );

  if (k.includes("python")) {
    return wrap(
      "#EEF5FF",
      "#3776AB",
      <svg viewBox="0 0 24 24" className="h-6 w-6" fill="currentColor" aria-hidden="true">
        <path d="M11.9 2C7.4 2 7.7 4 7.7 4v2.1h4.3v.7H5.9S3 6.5 3 11.1c0 4.6 2.5 4.4 2.5 4.4h1.5v-2.2s-.1-2.5 2.5-2.5h4.2s2.4 0 2.4-2.3V4.4S16.5 2 11.9 2zm-2.3 1.4a.8.8 0 1 1 0 1.6.8.8 0 0 1 0-1.6z" />
        <path
          fill="#FFD43B"
          d="M12.1 22c4.5 0 4.2-2 4.2-2v-2.1H12v-.7h6.1S21 17.5 21 12.9c0-4.6-2.5-4.4-2.5-4.4H17v2.2s.1 2.5-2.5 2.5h-4.2s-2.4 0-2.4 2.3v4.1S7.5 22 12.1 22zm2.3-1.4a.8.8 0 1 1 0-1.6.8.8 0 0 1 0 1.6z"
        />
      </svg>,
    );
  }

  if (k.includes("javascript")) {
    return wrap(
      "#F7DF1E",
      "#111111",
      <svg viewBox="0 0 24 24" className="h-6 w-6" fill="currentColor" aria-hidden="true">
        <path d="M9.7 17.6c0 1.7-1 2.5-2.4 2.5-.9 0-1.6-.4-2.1-1.1l1.2-.8c.3.4.5.7 1 .7.5 0 .8-.2.8-1V11h1.5v6.6zm3.8 2.5c-1.4 0-2.4-.7-2.9-1.6l1.2-.7c.3.5.8 1 1.6 1 .7 0 1.2-.3 1.2-.8 0-.6-.5-.8-1.4-1.2l-.5-.2c-1.4-.6-2.3-1.3-2.3-2.9 0-1.4 1.1-2.5 2.8-2.5 1.2 0 2.1.4 2.7 1.5l-1.2.8c-.3-.5-.7-.7-1.5-.7-.7 0-1.1.4-1.1.8 0 .6.4.8 1.3 1.2l.5.2c1.6.7 2.5 1.4 2.5 3 0 1.7-1.3 2.6-2.9 2.6z" />
      </svg>,
    );
  }

  if (k.includes("typescript")) {
    return wrap(
      "#3178C6",
      "#FFFFFF",
      <svg viewBox="0 0 24 24" className="h-6 w-6" fill="currentColor" aria-hidden="true">
        <path d="M4 11h7v1.5H8.4V20H6.7v-7.5H4V11zm10.2 9c-1.3 0-2.3-.5-2.9-1.2l1-1.1c.5.5 1.1.9 1.9.9.8 0 1.3-.4 1.3-1 0-.6-.4-.9-1.5-1.3l-.6-.2c-1.4-.5-2.2-1.2-2.2-2.6 0-1.4 1.1-2.4 2.8-2.4 1.2 0 2.1.4 2.8 1.1l-.9 1.1c-.5-.4-1.1-.7-1.8-.7-.7 0-1.1.3-1.1.8 0 .5.4.8 1.4 1.2l.6.2c1.5.5 2.3 1.2 2.3 2.7 0 1.6-1.3 2.5-3.1 2.5z" />
      </svg>,
    );
  }

  if (k === "c" || k === "c++") {
    return wrap(
      "#EBF2FC",
      "#00599C",
      <svg viewBox="0 0 24 24" className="h-6 w-6" fill="currentColor" aria-hidden="true">
        <path d="M12 2 3.5 7v10L12 22l8.5-5V7L12 2zm0 4.5a5.5 5.5 0 0 1 4.6 2.5l-2.3 1.3a2.9 2.9 0 0 0-2.3-1.2 2.9 2.9 0 0 0 0 5.8 2.9 2.9 0 0 0 2.3-1.2l2.3 1.3A5.5 5.5 0 1 1 12 6.5z" />
        {k === "c++" && (
          <path d="M15.6 11.4h.9v-.9h.7v.9h.9v.7h-.9v.9h-.7v-.9h-.9v-.7zm3.1 0h.9v-.9h.7v.9h.9v.7h-.9v.9h-.7v-.9h-.9v-.7z" />
        )}
      </svg>,
    );
  }

  if (k.includes("sql")) {
    return wrap(
      "#ECFEFF",
      "#0284C7",
      <svg
        viewBox="0 0 24 24"
        className="h-6 w-6"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.9"
        aria-hidden="true"
      >
        <ellipse cx="12" cy="6" rx="7" ry="3" />
        <path d="M5 6v6c0 1.66 3.13 3 7 3s7-1.34 7-3V6" />
        <path d="M5 12v6c0 1.66 3.13 3 7 3s7-1.34 7-3v-6" />
      </svg>,
    );
  }

  if (k.includes("shell")) {
    return wrap(
      "#18181B",
      "#4ADE80",
      <svg
        viewBox="0 0 24 24"
        className="h-5 w-5"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <polyline points="5 17 11 12 5 7" />
        <line x1="12" y1="19" x2="19" y2="19" />
      </svg>,
    );
  }

  if (k.includes("react")) {
    return wrap(
      "#0B1320",
      "#61DAFB",
      <svg
        viewBox="0 0 24 24"
        className="h-6 w-6"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        aria-hidden="true"
      >
        <circle cx="12" cy="12" r="2" fill="currentColor" stroke="none" />
        <ellipse cx="12" cy="12" rx="9" ry="3.8" />
        <ellipse cx="12" cy="12" rx="9" ry="3.8" transform="rotate(60 12 12)" />
        <ellipse cx="12" cy="12" rx="9" ry="3.8" transform="rotate(120 12 12)" />
      </svg>,
    );
  }

  if (k.includes("next")) {
    return wrap(
      "#111111",
      "#FFFFFF",
      <svg viewBox="0 0 24 24" className="h-6 w-6" fill="currentColor" aria-hidden="true">
        <path d="M12 2a10 10 0 1 0 7.6 16.5L9.8 7.5H8v9h1.6V10l8.9 10.2A10 10 0 0 0 12 2zm3.4 5.5v5.8l1.5 1.8V7.5h-1.5z" />
      </svg>,
    );
  }

  if (k.includes("tanstack")) {
    return wrap(
      "#FFFBEB",
      "#EA580C",
      <svg viewBox="0 0 24 24" className="h-6 w-6" fill="currentColor" aria-hidden="true">
        <circle cx="12" cy="12" r="9" fill="#FDE68A" />
        <path d="M5 14c3.5-3.2 10.5-3.2 14 0v2.5c-3.5-2-10.5-2-14 0V14z" fill="#0EA5E9" />
        <circle cx="12" cy="8.5" r="2.2" fill="#EA580C" />
      </svg>,
    );
  }

  if (k.includes("node")) {
    return wrap(
      "#ECFDF5",
      "#339933",
      <svg viewBox="0 0 24 24" className="h-6 w-6" fill="currentColor" aria-hidden="true">
        <path d="M12 2 3.5 7v10L12 22l8.5-5V7L12 2zm0 2.3 6.5 3.8v7.8L12 19.7l-6.5-3.8V8.1L12 4.3z" />
        <path d="M12 8.2a3.8 3.8 0 1 0 3.8 3.8 3.8 3.8 0 0 0-3.8-3.8z" />
      </svg>,
    );
  }

  if (k.includes("tailwind")) {
    return wrap(
      "#ECFEFF",
      "#06B6D4",
      <svg viewBox="0 0 24 24" className="h-6 w-6" fill="currentColor" aria-hidden="true">
        <path d="M12 6c-2.7 0-4.3 1.3-5 4 1-1.3 2.2-1.8 3.5-1.5.8.2 1.3.8 1.9 1.4 1 1 2.1 2.1 4.6 2.1 2.7 0 4.3-1.3 5-4-1 1.3-2.2 1.8-3.5 1.5-.8-.2-1.3-.8-1.9-1.4C15.6 7.1 14.5 6 12 6zM7 12c-2.7 0-4.3 1.3-5 4 1-1.3 2.2-1.8 3.5-1.5.8.2 1.3.8 1.9 1.4 1 1 2.1 2.1 4.6 2.1 2.7 0 4.3-1.3 5-4-1 1.3-2.2 1.8-3.5 1.5-.8-.2-1.3-.8-1.9-1.4-1-1-2.1-2.1-4.6-2.1z" />
      </svg>,
    );
  }

  if (k.includes("three")) {
    return wrap(
      "#F4F4F5",
      "#111111",
      <svg
        viewBox="0 0 24 24"
        className="h-6 w-6"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.7"
        aria-hidden="true"
      >
        <polygon points="4 19 12 4 20 19 4 19" />
        <polygon points="8.5 19 12 11.5 15.5 19 8.5 19" />
      </svg>,
    );
  }

  if (k.includes("html")) {
    return wrap(
      "#FFF1EC",
      "#E34F26",
      <svg viewBox="0 0 24 24" className="h-6 w-6" fill="currentColor" aria-hidden="true">
        <path d="M4 3h16l-1.5 16.2L12 21l-6.5-1.8L4 3zm3.2 4.2.3 3.3h6.9l-.2 2.4-2.2.6-2.2-.6-.1-1.5H7.7l.3 3.1 4 1.1 4-1.1.5-5.6H9.3l-.1-1.7h7.3l.2-1.7H7.2z" />
      </svg>,
    );
  }

  if (k.includes("tensorflow")) {
    return wrap(
      "#FFF7ED",
      "#FF6F00",
      <svg viewBox="0 0 24 24" className="h-6 w-6" fill="currentColor" aria-hidden="true">
        <path d="M12 2 3.5 6.8v3.6l6-3.4V22l2.5-1.4V2zm1 0v18.6l2.5 1.4v-7l2.5 1.4v-3.3l-2.5-1.4V7l5.5 3.1V6.8L13 2z" />
      </svg>,
    );
  }

  if (k.includes("scikit")) {
    return wrap(
      "#FFF7ED",
      "#F7931E",
      <svg viewBox="0 0 24 24" className="h-6 w-6" fill="currentColor" aria-hidden="true">
        <circle cx="9.5" cy="13.5" r="5.5" fill="#F7931E" />
        <circle cx="15.5" cy="9.5" r="4" fill="#3499CD" fillOpacity="0.88" />
      </svg>,
    );
  }

  if (k.includes("opencv") || k.includes("mediapipe")) {
    return wrap(
      "#F0FDF4",
      "#16A34A",
      <svg viewBox="0 0 24 24" className="h-6 w-6" fill="currentColor" aria-hidden="true">
        <circle cx="12" cy="7" r="3.5" fill="#EF4444" />
        <circle cx="7" cy="16" r="3.5" fill="#22C55E" />
        <circle cx="17" cy="16" r="3.5" fill="#2563EB" />
      </svg>,
    );
  }

  if (k.includes("machine learning") || k.includes("llm")) {
    return wrap(
      "#EEF2FF",
      "#4F46E5",
      <svg
        viewBox="0 0 24 24"
        className="h-6 w-6"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        aria-hidden="true"
      >
        <circle cx="12" cy="12" r="3" />
        <circle cx="5" cy="6" r="2" />
        <circle cx="19" cy="6" r="2" />
        <circle cx="5" cy="18" r="2" />
        <circle cx="19" cy="18" r="2" />
        <path d="M6.7 7.4 9.6 10M17.3 7.4 14.4 10M6.7 16.6 9.6 14M17.3 16.6 14.4 14" />
      </svg>,
    );
  }

  if (k.includes("solidity") || k.includes("smart contract")) {
    return wrap(
      "#F4F4F5",
      "#363636",
      <svg viewBox="0 0 24 24" className="h-6 w-6" fill="currentColor" aria-hidden="true">
        <path d="M12 2 6.5 11.5h11L12 2zm0 20 5.5-9.5h-11L12 22z" opacity="0.85" />
      </svg>,
    );
  }

  if (k.includes("solana")) {
    return wrap(
      "#0B101D",
      "#14F195",
      <svg viewBox="0 0 24 24" className="h-6 w-6" fill="currentColor" aria-hidden="true">
        <path d="M5 7h12l2-2.5H7L5 7zm14 4.5H7L5 14h12l2-2.5zM5 19.5h12l2-2.5H7l-2 2.5z" />
      </svg>,
    );
  }

  if (k.includes("web3") || k.includes("vote") || k.includes("wallet")) {
    return wrap(
      "#F5F3FF",
      "#7C3AED",
      <svg
        viewBox="0 0 24 24"
        className="h-6 w-6"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        aria-hidden="true"
      >
        <polygon points="12 2 21 7 21 17 12 22 3 17 3 7 12 2" />
        <polyline points="3.3 7 12 12 20.7 7" />
        <line x1="12" y1="22" x2="12" y2="12" />
      </svg>,
    );
  }

  if (k.includes("docker")) {
    return wrap(
      "#EFF6FF",
      "#2496ED",
      <svg viewBox="0 0 24 24" className="h-6 w-6" fill="currentColor" aria-hidden="true">
        <path d="M4 13h3v-2.5H4V13zm3.8 0h3v-2.5h-3V13zm3.8 0h3v-2.5h-3V13zm-3.8-3.2h3V7.3h-3v2.5zm3.8 0h3V7.3h-3v2.5zm7.8 2.4c-.6-.4-1.7-.5-2.3-.3-.1-1-.7-1.9-1.5-2.5l-.4-.3-.3.4c-.4.7-.5 1.7-.1 2.4.3.6.9 1 1.6 1.2H2.5c-.2 2.3.5 4.4 2.1 5.8 1.5 1.3 3.7 1.9 6.2 1.9 5.5 0 9.6-2.5 11.4-7.2.7 0 2.1 0 2.8-1.4l.1-.2-.5-.8z" />
      </svg>,
    );
  }

  if (k === "git") {
    return wrap(
      "#FFF1EE",
      "#F05032",
      <svg viewBox="0 0 24 24" className="h-6 w-6" fill="currentColor" aria-hidden="true">
        <path d="M21.4 11.3 12.7 2.6a1 1 0 0 0-1.4 0L9.5 4.4l2.2 2.2a1.3 1.3 0 0 1 1.6 1.6l2.1 2.1a1.3 1.3 0 1 1-.8.8l-2-2v5.2a1.3 1.3 0 1 1-1.1 0V9a1.3 1.3 0 0 1-.7-1.7L8.6 5.2l-6 6a1 1 0 0 0 0 1.4l8.7 8.7a1 1 0 0 0 1.4 0l8.7-8.7a1 1 0 0 0 0-1.3z" />
      </svg>,
    );
  }

  if (k.includes("github")) {
    return wrap("#181717", "#FFFFFF", <Github className="h-5 w-5" aria-hidden="true" />);
  }

  if (k.includes("fastapi")) {
    return wrap(
      "#ECFDF5",
      "#059669",
      <svg viewBox="0 0 24 24" className="h-6 w-6" fill="currentColor" aria-hidden="true">
        <circle cx="12" cy="12" r="9.5" />
        <path d="M13.2 6.2 8.2 13h3.6l-.8 4.8L16 11h-3.6l.8-4.8z" fill="#FFFFFF" />
      </svg>,
    );
  }

  if (k.includes("flask")) {
    return wrap(
      "#18181B",
      "#FFFFFF",
      <svg
        viewBox="0 0 24 24"
        className="h-5 w-5"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.9"
        aria-hidden="true"
      >
        <path d="M9 3h6M10 3v5l-5 9a2 2 0 0 0 1.7 3h10.6a2 2 0 0 0 1.7-3l-5-9V3" />
      </svg>,
    );
  }

  if (k.includes("supabase")) {
    return wrap(
      "#ECFDF5",
      "#3ECF8E",
      <svg viewBox="0 0 24 24" className="h-6 w-6" fill="currentColor" aria-hidden="true">
        <path d="M13.4 21.3c-.6.7-1.8.3-1.8-.6v-7.5h7.6c1.4 0 2.1 1.6 1.2 2.7l-7 5.4zM10.6 2.7c.6-.7 1.8-.3 1.8.6v7.5H4.8c-1.4 0-2.1-1.6-1.2-2.7l7-5.4z" />
      </svg>,
    );
  }

  if (k.includes("vercel")) {
    return wrap(
      "#111111",
      "#FFFFFF",
      <svg viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor" aria-hidden="true">
        <polygon points="12 4 21 19 3 19" />
      </svg>,
    );
  }

  if (k.includes("figma")) {
    return wrap(
      "#1E1E1E",
      "#FFFFFF",
      <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden="true">
        <circle cx="14.5" cy="12" r="2.5" fill="#1ABCFE" />
        <path d="M9.5 4.5h2.5v5H9.5a2.5 2.5 0 0 1 0-5z" fill="#F24E1E" />
        <path d="M12 4.5h2.5a2.5 2.5 0 0 1 0 5H12v-5z" fill="#FF7262" />
        <path d="M9.5 9.5H12v5H9.5a2.5 2.5 0 0 1 0-5z" fill="#A259FF" />
        <path d="M9.5 14.5H12V17a2.5 2.5 0 1 1-2.5-2.5z" fill="#0ACF83" />
      </svg>,
    );
  }

  return wrap("#F4F4F0", "#2558FF", <Code2 className="h-5 w-5" aria-hidden="true" />);
}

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

        {/* Logo-only Skill Groups + Language Distribution */}
        <div className="grid gap-6 lg:grid-cols-[1.15fr_0.85fr]">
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
                <div className="mb-4 flex items-center justify-between">
                  <span className="inline-flex items-center gap-2 text-sm font-semibold text-foreground">
                    <Layers className="h-3.5 w-3.5 text-[#2558FF]" />
                    {grp.title}
                  </span>
                  <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
                    {grp.tag}
                  </span>
                </div>
                <div className="flex flex-wrap gap-2.5">
                  {grp.items.map((item) => (
                    <TechLogoMark key={item} name={item} />
                  ))}
                </div>
              </motion.div>
            ))}
          </div>

          {/* GitHub Stack Distribution with Language Logos Only */}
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

              <div className="mt-6 space-y-4">
                {GITHUB_HIGHLIGHTS.languages.map((lang) => {
                  const pct = Math.round((lang.count / maxLang) * 100);
                  return (
                    <div key={lang.name} className="flex items-center gap-3.5">
                      <div className="shrink-0">
                        <TechLogoMark name={lang.name} />
                      </div>
                      <div className="flex-1">
                        <div className="mb-1.5 flex items-center justify-end">
                          <span className="font-mono text-[10px] text-white/65">
                            {lang.count} repos
                          </span>
                        </div>
                        <div className="h-2 w-full overflow-hidden rounded-full bg-white/10">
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
      </div>
    </section>
  );
}
