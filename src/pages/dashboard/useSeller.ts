import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";
import { getMyShop } from "@/lib/api";

export function useSeller() {
  const { user } = useAuth();
  const shop = useQuery({ queryKey: ["my-shop", user?.id], queryFn: () => getMyShop(user!.id), enabled: !!user });
  return { user: user!, shop: shop.data ?? null, loading: shop.isLoading, refetch: shop.refetch };
}
