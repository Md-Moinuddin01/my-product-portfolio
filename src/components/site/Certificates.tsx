import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { CERTIFICATES, BADGES_AND_PASSES } from "@/data/portfolio";
import { Link } from "@tanstack/react-router";
import { ArrowLeft, RotateCcw, X } from "lucide-react";

export function Certificates() {
  const [selectedCert, setSelectedCert] = useState<{ title: string; image: string } | null>(null);
  const [rotation, setRotation] = useState(0);
  const [activeTab, setActiveTab] = useState<"certificates" | "badges">("certificates");

  useEffect(() => {
    if (!selectedCert) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setSelectedCert(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [selectedCert]);

  return (
    <section id="certificates" className="mx-auto max-w-[1440px] px-4 py-14 sm:px-8 sm:py-20">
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
            Certificates &amp; <span className="italic text-[#2558FF]">passes</span>
          </h1>
          <p className="mt-3 max-w-xl text-sm text-muted-foreground">
            Accredited technical sessions, hackathon VIP passes, state athletics, and cultural
            honors.
          </p>
        </div>

        <div className="inline-flex rounded-full border border-black/10 bg-white p-1">
          <button
            type="button"
            onClick={() => setActiveTab("certificates")}
            className={`rounded-full px-4 py-1.5 text-xs font-medium transition-colors ${
              activeTab === "certificates"
                ? "bg-[#2558FF] text-white"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            Certificates ({CERTIFICATES.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("badges")}
            className={`rounded-full px-4 py-1.5 text-xs font-medium transition-colors ${
              activeTab === "badges"
                ? "bg-[#2558FF] text-white"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            VIP Passes ({BADGES_AND_PASSES.length})
          </button>
        </div>
      </div>

      {activeTab === "certificates" ? (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {CERTIFICATES.map((cert, idx) => (
            <motion.button
              key={cert.title}
              type="button"
              onClick={() => {
                setRotation(0);
                setSelectedCert({ title: cert.title, image: cert.image });
              }}
              initial={{ opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.15 }}
              transition={{ duration: 0.4, delay: (idx % 3) * 0.04 }}
              className="group flex flex-col overflow-hidden rounded-2xl border border-black/8 bg-white text-left shadow-sm transition-shadow hover:shadow-xl"
            >
              <div className="aspect-[4/3] w-full overflow-hidden bg-[#ECECE6]">
                <img
                  src={cert.image}
                  alt={cert.title}
                  loading="lazy"
                  className="h-full w-full object-cover object-top transition-transform duration-500 group-hover:scale-105"
                />
              </div>
              <div className="p-4">
                <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#2558FF]">
                  {cert.issuer} · {cert.year}
                </p>
                <h2 className="mt-1 text-sm font-semibold text-foreground">{cert.title}</h2>
                <p className="mt-1.5 line-clamp-2 text-xs text-muted-foreground">{cert.detail}</p>
              </div>
            </motion.button>
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {BADGES_AND_PASSES.map((badge) => (
            <div
              key={badge.title}
              className="flex flex-col justify-between rounded-2xl border border-black/8 bg-white p-6 shadow-sm"
            >
              <div>
                <span className="inline-block rounded-full bg-[#2558FF]/10 px-3 py-1 font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[#2558FF]">
                  {badge.tag}
                </span>
                <h2 className="mt-3 text-lg font-semibold text-foreground">{badge.title}</h2>
                <p className="mt-1 font-mono text-[11px] text-muted-foreground">
                  {badge.issuer} · {badge.year}
                </p>
                <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
                  {badge.description}
                </p>
              </div>
              <p className="mt-4 border-t border-black/8 pt-3 font-mono text-[10px] uppercase tracking-[0.12em] text-muted-foreground">
                {badge.type}
              </p>
            </div>
          ))}
        </div>
      )}

      {/* Lightbox Modal */}
      <AnimatePresence>
        {selectedCert && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setSelectedCert(null)}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-md"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="relative max-h-[90vh] max-w-4xl overflow-hidden rounded-3xl bg-white p-4 shadow-2xl"
            >
              <div className="mb-3 flex items-center justify-between gap-4">
                <p className="truncate text-sm font-semibold text-foreground">
                  {selectedCert.title}
                </p>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setRotation((r) => (r + 90) % 360)}
                    aria-label="Rotate certificate"
                    className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-black/10 hover:bg-black/5"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedCert(null)}
                    aria-label="Close modal"
                    className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-black text-white hover:bg-[#2558FF]"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
              <img
                src={selectedCert.image}
                alt={selectedCert.title}
                style={{ transform: `rotate(${rotation}deg)` }}
                className="max-h-[75vh] w-auto rounded-xl object-contain transition-transform duration-300"
              />
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
