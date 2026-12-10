import { BadgeCheck } from "lucide-react";
import { cn } from "@/lib/utils";

/** Marks products sold by the platform itself. */
export function OriginalsBadge({ className, size = "sm" }: { className?: string; size?: "sm" | "md" }) {
  return (
    <span className={cn("inline-flex items-center gap-1 rounded-full bg-foreground font-semibold text-background",
      size === "sm" ? "px-2 py-0.5 text-[11px]" : "px-3 py-1 text-xs", className)}>
      <BadgeCheck className={size === "sm" ? "h-3 w-3" : "h-3.5 w-3.5"} /> Originals
    </span>
  );
}

export const ORIGINALS_NAME = "Digital Daily Planners Originals";
