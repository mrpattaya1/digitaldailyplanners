import { Link } from "react-router-dom";

export function LogoMark({ className = "h-9 w-9" }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 40" className={className} aria-hidden>
      <rect x="4" y="3" width="28" height="34" rx="6" className="fill-primary" />
      <rect x="8" y="7" width="20" height="26" rx="3" fill="#FFFDF9" />
      <rect x="32" y="8" width="5" height="7" rx="2" fill="#E9A86B" />
      <rect x="32" y="17" width="5" height="7" rx="2" fill="#9DB59E" />
      <rect x="32" y="26" width="5" height="7" rx="2" fill="#7F9BB3" />
      <path d="M12 14h12M12 19h12M12 24h8" stroke="#3B2F2A" strokeWidth="2" strokeLinecap="round" opacity=".55" />
      <circle cx="12" cy="29" r="1.6" className="fill-primary" />
    </svg>
  );
}

export function Logo() {
  return (
    <Link to="/" className="flex shrink-0 items-center gap-2 rounded-lg" aria-label="Digital Daily Planners home">
      <LogoMark />
      <span className="hidden font-display text-[1.35rem] font-semibold leading-none tracking-tight sm:block">
        digital<span className="text-primary">daily</span>planners
      </span>
    </Link>
  );
}
