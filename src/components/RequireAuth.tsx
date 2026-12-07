import { Navigate, useLocation } from "react-router-dom";
import { Loader2 } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { isDemo } from "@/integrations/supabase/client";
import { EmptyState } from "@/components/ui/misc";
import type { ReactNode } from "react";

export function RequireAuth({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth();
  const loc = useLocation();
  if (isDemo)
    return (
      <div className="container py-20">
        <EmptyState title="Available once you go live">
          Accounts, purchases and the seller dashboard turn on when you connect Supabase. Follow the setup steps in the README.
        </EmptyState>
      </div>
    );
  if (loading) return <div className="grid place-items-center py-32"><Loader2 className="h-8 w-8 animate-spin text-muted-foreground" /></div>;
  if (!user) return <Navigate to={`/auth?next=${encodeURIComponent(loc.pathname + loc.search)}`} replace />;
  return <>{children}</>;
}
