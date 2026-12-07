import { Star } from "lucide-react";
import { cn } from "@/lib/utils";
import type { HTMLAttributes, ReactNode } from "react";

export function Badge({ className, tone = "muted", ...p }: HTMLAttributes<HTMLSpanElement> & { tone?: "muted" | "primary" | "sage" | "outline" }) {
  const tones = {
    muted: "bg-muted text-foreground",
    primary: "bg-accent text-accent-foreground",
    sage: "bg-sage text-secondary dark:text-secondary",
    outline: "border border-border",
  };
  return <span className={cn("inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold", tones[tone], className)} {...p} />;
}

export function Stars({ value, count, size = 14, className }: { value: number; count?: number; size?: number; className?: string }) {
  const rounded = Math.round(value * 2) / 2;
  return (
    <span className={cn("inline-flex items-center gap-1", className)} aria-label={`Rated ${value.toFixed(1)} out of 5${count != null ? `, ${count} reviews` : ""}`}>
      <span className="inline-flex" aria-hidden>
        {[1, 2, 3, 4, 5].map((i) => (
          <Star key={i} width={size} height={size}
            className={cn("text-star", i <= rounded ? "fill-star" : i - 0.5 === rounded ? "fill-star/50" : "fill-transparent text-star/40")} />
        ))}
      </span>
      {count != null && <span className="text-xs text-muted-foreground">({count.toLocaleString()})</span>}
    </span>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn("animate-pulse rounded-xl bg-muted", className)} />;
}

export function EmptyState({ icon, title, children }: { icon?: ReactNode; title: string; children?: ReactNode }) {
  return (
    <div className="mx-auto flex max-w-md flex-col items-center gap-3 rounded-3xl border border-dashed p-10 text-center">
      {icon && <div className="text-muted-foreground">{icon}</div>}
      <h3 className="text-xl font-semibold">{title}</h3>
      {children && <div className="text-sm text-muted-foreground">{children}</div>}
    </div>
  );
}

export function Card({ className, ...p }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("rounded-2xl border bg-card text-card-foreground", className)} {...p} />;
}
