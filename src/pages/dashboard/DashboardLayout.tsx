import { NavLink, Outlet } from "react-router-dom";
import { CreditCard, LayoutDashboard, Loader2, Package, Settings, Wallet } from "lucide-react";
import { Seo } from "@/components/layout/Seo";
import { cn } from "@/lib/utils";
import { useSeller } from "./useSeller";
import ShopSettings from "./ShopSettings";

const NAV = [
  { to: "/dashboard", icon: LayoutDashboard, label: "Overview", end: true },
  { to: "/dashboard/listings", icon: Package, label: "Listings" },
  { to: "/dashboard/payouts", icon: Wallet, label: "Payouts" },
  { to: "/dashboard/plan", icon: CreditCard, label: "Plan & billing" },
  { to: "/dashboard/shop", icon: Settings, label: "Shop settings" },
];

export default function DashboardLayout() {
  const { shop, loading } = useSeller();
  if (loading) return <div className="grid place-items-center py-32"><Loader2 className="h-8 w-8 animate-spin text-muted-foreground" /></div>;
  if (!shop)
    return (
      <div className="container max-w-2xl py-12">
        <Seo title="Open your shop" description="Create your seller shop." path="/dashboard" noindex />
        <p className="text-sm font-bold uppercase tracking-widest text-primary">Step 1 of 3</p>
        <h1 className="mt-2 text-4xl font-semibold">Name your shop</h1>
        <p className="mt-2 text-muted-foreground">You can change everything later. Next you'll connect payouts and add your first listing.</p>
        <div className="mt-8"><ShopSettings /></div>
      </div>
    );
  return (
    <div className="container py-8">
      <Seo title="Seller dashboard" description="Manage your shop." path="/dashboard" noindex />
      <div className="grid gap-8 lg:grid-cols-[220px_1fr]">
        <aside>
          <p className="mb-4 truncate px-3 font-display text-xl font-semibold">{shop.name}</p>
          <nav className="scrollbar-none flex gap-1 overflow-x-auto lg:flex-col" aria-label="Dashboard">
            {NAV.map((n) => (
              <NavLink key={n.to} to={n.to} end={n.end}
                className={({ isActive }) => cn("flex shrink-0 items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium hover:bg-muted", isActive && "bg-muted font-bold")}>
                <n.icon className="h-4 w-4" /> {n.label}
              </NavLink>
            ))}
          </nav>
        </aside>
        <section className="min-w-0"><Outlet /></section>
      </div>
    </div>
  );
}
