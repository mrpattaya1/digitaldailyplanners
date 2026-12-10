import { FormEvent, useEffect, useState } from "react";
import { Link, NavLink, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { BadgeCheck, Heart, LayoutDashboard, Library, LogOut, Moon, Search, Store, Sun, User } from "lucide-react";
import { Logo } from "./Logo";
import { Button } from "@/components/ui/button";
import { CATEGORIES } from "@/data/catalog";
import { useAuth } from "@/hooks/useAuth";
import { useTheme } from "@/hooks/useTheme";
import { isDemo } from "@/integrations/supabase/client";
import { cn } from "@/lib/utils";

function SearchBar({ className }: { className?: string }) {
  const [params] = useSearchParams();
  const [q, setQ] = useState(params.get("q") ?? "");
  const navigate = useNavigate();
  useEffect(() => setQ(params.get("q") ?? ""), [params]);
  const submit = (e: FormEvent) => {
    e.preventDefault();
    navigate(`/search?q=${encodeURIComponent(q.trim().slice(0, 100))}`);
  };
  return (
    <form role="search" onSubmit={submit} className={cn("relative flex-1", className)}>
      <label htmlFor="site-search" className="sr-only">Search digital planners</label>
      <input
        id="site-search"
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder="Search for 2027 planners, stickers, Notion templates…"
        maxLength={100}
        className="h-12 w-full rounded-full border-2 border-foreground/80 bg-card pl-5 pr-14 text-[15px] placeholder:text-muted-foreground focus-visible:border-primary focus-visible:ring-0"
      />
      <button type="submit" aria-label="Search" className="absolute right-1.5 top-1.5 grid h-9 w-9 place-items-center rounded-full bg-primary text-primary-foreground transition hover:brightness-110">
        <Search className="h-[18px] w-[18px]" />
      </button>
    </form>
  );
}

function AccountMenu() {
  const { user, signOut } = useAuth();
  const [open, setOpen] = useState(false);
  const loc = useLocation();
  useEffect(() => setOpen(false), [loc.pathname]);
  if (!user)
    return (
      <Button asChild variant="ghost" size="sm" className="font-semibold">
        <Link to="/auth">Sign in</Link>
      </Button>
    );
  return (
    <div className="relative">
      <button onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-haspopup="menu" aria-label="Account menu"
        className="grid h-10 w-10 place-items-center rounded-full hover:bg-muted">
        <User className="h-5 w-5" />
      </button>
      {open && (
        <div role="menu" className="absolute right-0 top-12 z-50 w-56 overflow-hidden rounded-2xl border bg-card p-1.5 shadow-xl">
          <p className="truncate px-3 py-2 text-xs text-muted-foreground">{user.email}</p>
          {[
            { to: "/library", icon: Library, label: "Purchases & downloads" },
            { to: "/favorites", icon: Heart, label: "Favorites" },
            { to: "/dashboard", icon: LayoutDashboard, label: "Seller dashboard" },
          ].map((i) => (
            <Link key={i.to} role="menuitem" to={i.to} className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm hover:bg-muted">
              <i.icon className="h-4 w-4" /> {i.label}
            </Link>
          ))}
          <button role="menuitem" onClick={() => signOut()} className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-sm hover:bg-muted">
            <LogOut className="h-4 w-4" /> Sign out
          </button>
        </div>
      )}
    </div>
  );
}

export function Header() {
  const { theme, toggle } = useTheme();
  return (
    <header className="sticky top-0 z-40 border-b bg-background/90 backdrop-blur supports-[backdrop-filter]:bg-background/80">
      {isDemo && (
        <div className="bg-foreground px-4 py-1.5 text-center text-xs font-medium text-background">
          Preview mode with sample listings. Connect Supabase to go live.
        </div>
      )}
      <div className="container flex h-[72px] items-center gap-3 md:gap-6">
        <Logo />
        <SearchBar className="hidden md:block" />
        <nav className="ml-auto flex items-center gap-0.5 md:ml-0" aria-label="Account">
          <Button asChild variant="ghost" size="sm" className="hidden lg:inline-flex">
            <Link to="/sell"><Store /> Sell planners</Link>
          </Button>
          <button onClick={toggle} aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"} className="grid h-10 w-10 place-items-center rounded-full hover:bg-muted">
            {theme === "dark" ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
          </button>
          <Link to="/favorites" aria-label="Favorites" className="grid h-10 w-10 place-items-center rounded-full hover:bg-muted">
            <Heart className="h-5 w-5" />
          </Link>
          <AccountMenu />
        </nav>
      </div>
      <div className="container pb-3 md:hidden"><SearchBar /></div>
      <nav aria-label="Categories" className="container scrollbar-none flex gap-1 overflow-x-auto pb-2 text-sm">
        <NavLink to="/originals"
          className={({ isActive }) => cn("flex shrink-0 items-center gap-1 rounded-full bg-foreground px-3 py-1.5 font-semibold text-background transition hover:opacity-90", isActive && "ring-2 ring-primary ring-offset-2 ring-offset-background")}>
          <BadgeCheck className="h-3.5 w-3.5" /> Originals
        </NavLink>
        {CATEGORIES.slice(0, 9).map((c) => (
          <NavLink key={c.slug} to={`/c/${c.slug}`}
            className={({ isActive }) => cn("shrink-0 rounded-full px-3 py-1.5 font-medium text-foreground/80 transition hover:bg-muted hover:text-foreground", isActive && "bg-muted text-foreground")}>
            {c.name}
          </NavLink>
        ))}
        <NavLink to="/sell" className="shrink-0 rounded-full px-3 py-1.5 font-semibold text-primary hover:bg-accent lg:hidden">Sell on DDP</NavLink>
      </nav>
    </header>
  );
}
