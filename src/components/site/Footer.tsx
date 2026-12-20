import { PROFILE } from "@/data/portfolio";
import { Link } from "@tanstack/react-router";

export function Footer() {
  return (
    <footer className="bg-[#122D94] text-white/80 border-t border-white/10 px-4 py-8 sm:px-8">
      <div className="mx-auto flex max-w-[1440px] flex-col items-start justify-between gap-6 sm:flex-row sm:items-center">
        <div className="flex items-center gap-3">
          <img
            src="/images/moin-speaker.jpg"
            alt={PROFILE.shortName}
            className="h-8 w-8 rounded-full object-cover object-top ring-2 ring-white/40"
          />
          <div>
            <p className="text-sm font-semibold text-white">{PROFILE.shortName}</p>
            <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-white/60">
              {PROFILE.location} · AI/ML &amp; Web3
            </p>
          </div>
        </div>

        <nav className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs">
          <Link to="/projects" className="hover:text-white transition-colors">
            Projects
          </Link>
          <Link to="/experience" className="hover:text-white transition-colors">
            Experience
          </Link>
          <Link to="/certificates" className="hover:text-white transition-colors">
            Certificates
          </Link>
          <a
            href={PROFILE.links.github}
            target="_blank"
            rel="noreferrer noopener"
            className="hover:text-white transition-colors"
          >
            GitHub
          </a>
          <a
            href={PROFILE.links.linkedin}
            target="_blank"
            rel="noreferrer noopener"
            className="hover:text-white transition-colors"
          >
            LinkedIn
          </a>
          <a
            href={PROFILE.links.blog}
            target="_blank"
            rel="noreferrer noopener"
            className="hover:text-white transition-colors"
          >
            Blog
          </a>
        </nav>

        <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-white/50">
          © {new Date().getFullYear()} {PROFILE.shortName}
        </p>
      </div>
    </footer>
  );
}
