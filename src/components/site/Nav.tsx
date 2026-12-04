import { Link, useLocation, useNavigate } from "@tanstack/react-router";
import { motion, AnimatePresence } from "motion/react";
import { ArrowUpRight, Menu, X } from "lucide-react";
import { useEffect, useState } from "react";
import { PROFILE } from "@/data/portfolio";

const NAV_LINKS = [
  { label: "Work", to: "/", hash: "work" },
  { label: "Projects", to: "/projects" },
  { label: "Experience", to: "/experience" },
  { label: "Certificates", to: "/certificates" },
  { label: "Contact", to: "/", hash: "contact" },
];

export function startSmoothNavigation(callback: () => void) {
  if (
    typeof document !== "undefined" &&
    "startViewTransition" in document &&
    window.matchMedia("(prefers-reduced-motion: no-preference)").matches
  ) {
    document.startViewTransition(() => {
      callback();
    });
  } else {
    callback();
  }
}

export function Nav() {
  const location = useLocation();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [clickPulseCount, setClickPulseCount] = useState(0);
  const [profilePopupOpen, setProfilePopupOpen] = useState(false);

  // Trigger popup animation on top-left moin. + photo pill whenever any click happens anywhere on the site
  useEffect(() => {
    const onAnyClick = () => {
      setClickPulseCount((c) => c + 1);
    };
    window.addEventListener("pointerdown", onAnyClick, { passive: true });
    return () => window.removeEventListener("pointerdown", onAnyClick);
  }, []);

  const isActive = (item: (typeof NAV_LINKS)[number]) => {
    if (item.to !== "/" && location.pathname.startsWith(item.to)) return true;
    if (item.to === "/" && location.pathname === "/" && item.label === "Work") return true;
    return false;
  };

  const handleNavClick = (
    e: React.MouseEvent<HTMLAnchorElement>,
    item: (typeof NAV_LINKS)[number],
  ) => {
    setMobileOpen(false);
    if (item.hash) {
      e.preventDefault();
      if (location.pathname === "/") {
        document.getElementById(item.hash)?.scrollIntoView({ behavior: "smooth" });
      } else {
        startSmoothNavigation(() => {
          void navigate({ to: "/" }).then(() => {
            setTimeout(() => {
              document.getElementById(item.hash!)?.scrollIntoView({ behavior: "smooth" });
            }, 80);
          });
        });
      }
      return;
    }

    if (item.to !== location.pathname) {
      e.preventDefault();
      startSmoothNavigation(() => {
        void navigate({ to: item.to });
      });
    }
  };

  const handleStartProject = () => {
    setMobileOpen(false);
    if (location.pathname === "/") {
      document.getElementById("contact")?.scrollIntoView({ behavior: "smooth" });
    } else {
      startSmoothNavigation(() => {
        void navigate({ to: "/" }).then(() => {
          setTimeout(() => {
            document.getElementById("contact")?.scrollIntoView({ behavior: "smooth" });
          }, 80);
        });
      });
    }
  };

  return (
    <header className="fixed inset-x-0 top-0 z-50 px-4 py-3.5 sm:px-8 sm:py-4 pointer-events-none">
      <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-4">
        {/* Left Brand Mark with photo — pops up on any click anywhere on the website */}
        <div className="pointer-events-auto relative">
          <motion.button
            key={clickPulseCount}
            type="button"
            onClick={() => setProfilePopupOpen((v) => !v)}
            initial={clickPulseCount === 0 ? false : { scale: 1.24, y: -4, rotate: -3 }}
            animate={{ scale: 1, y: 0, rotate: 0 }}
            whileHover={{ scale: 1.06 }}
            whileTap={{ scale: 0.94 }}
            transition={{ type: "spring", stiffness: 420, damping: 18 }}
            aria-label="MD Moinuddin profile badge"
            className="relative inline-flex items-center gap-2 rounded-full bg-white/90 px-2.5 py-1.5 text-sm font-semibold tracking-tight text-foreground shadow-[0_6px_20px_rgba(37,88,255,0.16)] backdrop-blur-md border border-black/8"
          >
            {clickPulseCount > 0 && (
              <motion.span
                key={`ring-${clickPulseCount}`}
                initial={{ opacity: 0.7, scale: 0.9 }}
                animate={{ opacity: 0, scale: 1.65 }}
                transition={{ duration: 0.55, ease: "easeOut" }}
                className="pointer-events-none absolute inset-0 rounded-full border-2 border-[#2558FF]"
              />
            )}
            <img
              src="/images/moin-speaker.jpg"
              alt="MD Moinuddin"
              className="h-6 w-6 rounded-full object-cover object-top ring-1 ring-[#2558FF]/45"
            />
            <span className="pr-1">moin.</span>
          </motion.button>

          {/* Mini Profile Popup when badge is clicked */}
          <AnimatePresence>
            {profilePopupOpen && (
              <motion.div
                initial={{ opacity: 0, scale: 0.85, y: -8 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.85, y: -8 }}
                transition={{ type: "spring", stiffness: 360, damping: 24 }}
                style={{ transformOrigin: "top left" }}
                className="absolute left-0 mt-2.5 w-64 rounded-2xl border border-black/10 bg-white/95 p-4 shadow-2xl backdrop-blur-xl"
              >
                <div className="flex items-center gap-3">
                  <img
                    src="/images/moin-speaker.jpg"
                    alt={PROFILE.shortName}
                    className="h-12 w-12 rounded-full object-cover object-top ring-2 ring-[#2558FF]/40"
                  />
                  <div>
                    <p className="text-sm font-semibold text-foreground">{PROFILE.shortName}</p>
                    <p className="font-mono text-[10px] text-[#2558FF]">{PROFILE.location}</p>
                  </div>
                </div>
                <p className="mt-2.5 text-xs leading-relaxed text-muted-foreground">
                  {PROFILE.subtitle}
                </p>
                <div className="mt-3 flex items-center justify-between gap-2 border-t border-black/8 pt-2.5">
                  <Link
                    to="/"
                    onClick={() => setProfilePopupOpen(false)}
                    className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#2558FF] hover:underline"
                  >
                    Home Top
                  </Link>
                  <button
                    type="button"
                    onClick={() => setProfilePopupOpen(false)}
                    className="rounded-full bg-black/5 px-2.5 py-1 text-[10px] font-medium text-foreground hover:bg-black/10"
                  >
                    Close
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Center Floating Pill Nav */}
        <nav
          aria-label="Primary"
          className="pointer-events-auto hidden md:flex items-center gap-1 rounded-full border border-black/8 bg-white/80 px-1.5 py-1 shadow-[0_4px_20px_rgba(0,0,0,0.06)] backdrop-blur-md"
        >
          {NAV_LINKS.map((item) => {
            const active = isActive(item);
            return (
              <a
                key={item.label}
                href={item.hash ? `/#${item.hash}` : item.to}
                onClick={(e) => handleNavClick(e, item)}
                className={`relative rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors ${
                  active ? "text-foreground" : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="nav-pill-active"
                    transition={{ type: "spring", stiffness: 360, damping: 30 }}
                    className="absolute inset-0 -z-10 rounded-full bg-black/[0.06]"
                  />
                )}
                {item.label}
              </a>
            );
          })}
        </nav>

        {/* Right Cobalt Pill CTA */}
        <div className="pointer-events-auto flex items-center gap-2">
          <button
            type="button"
            onClick={handleStartProject}
            className="spring-hover inline-flex items-center gap-1.5 rounded-full bg-[#2558FF] px-4 py-2 text-xs font-medium text-white shadow-[0_6px_20px_rgba(37,88,255,0.28)] hover:scale-[1.03] hover:bg-[#1E4BE0] active:scale-[0.98]"
          >
            <span>Start a project</span>
            <ArrowUpRight className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            aria-label={mobileOpen ? "Close menu" : "Open menu"}
            aria-expanded={mobileOpen}
            onClick={() => setMobileOpen((v) => !v)}
            className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-black/10 bg-white/85 text-foreground shadow-sm backdrop-blur-md md:hidden"
          >
            {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* Mobile Menu Drawer */}
      {mobileOpen && (
        <div className="pointer-events-auto mx-auto mt-2 max-w-sm rounded-2xl border border-black/10 bg-white/95 p-3 shadow-xl backdrop-blur-xl md:hidden">
          <div className="flex flex-col gap-1">
            {NAV_LINKS.map((item) => (
              <a
                key={item.label}
                href={item.hash ? `/#${item.hash}` : item.to}
                onClick={(e) => handleNavClick(e, item)}
                className="rounded-xl px-4 py-2.5 text-sm font-medium text-foreground transition-colors hover:bg-black/5"
              >
                {item.label}
              </a>
            ))}
          </div>
        </div>
      )}
    </header>
  );
}
