import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { getFavoriteIds, setFavorite } from "@/lib/api";
import { isDemo } from "@/integrations/supabase/client";
import { useAuth } from "./useAuth";

export function useFavorites() {
  const { user } = useAuth();
  const qc = useQueryClient();
  const navigate = useNavigate();
  const key = ["favorites", user?.id ?? "anon"];
  const { data: ids = [] } = useQuery({ queryKey: key, queryFn: () => getFavoriteIds(user?.id) });

  const m = useMutation({
    mutationFn: ({ id, on }: { id: string; on: boolean }) => setFavorite(user?.id, id, on),
    onMutate: async ({ id, on }) => {
      await qc.cancelQueries({ queryKey: key });
      const prev = qc.getQueryData<string[]>(key) ?? [];
      qc.setQueryData<string[]>(key, on ? [...prev, id] : prev.filter((x) => x !== id));
      return { prev };
    },
    onError: (e, _v, ctx) => {
      qc.setQueryData(key, ctx?.prev);
      toast.error((e as Error).message);
    },
    onSettled: () => qc.invalidateQueries({ queryKey: key }),
  });

  return {
    ids,
    isFavorite: (id: string) => ids.includes(id),
    toggle: (id: string) => {
      if (!user && !isDemo) {
        toast("Sign in to save favorites");
        navigate(`/auth?next=${encodeURIComponent(location.pathname)}`);
        return;
      }
      m.mutate({ id, on: !ids.includes(id) });
    },
  };
}
