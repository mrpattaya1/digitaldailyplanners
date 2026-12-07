import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Heart } from "lucide-react";
import { Seo } from "@/components/layout/Seo";
import { ProductGrid } from "@/components/product/ProductCard";
import { EmptyState } from "@/components/ui/misc";
import { useFavorites } from "@/hooks/useFavorites";
import { getProductsByIds } from "@/lib/api";

export default function Favorites() {
  const { ids } = useFavorites();
  const { data = [], isLoading } = useQuery({ queryKey: ["fav-products", ids], queryFn: () => getProductsByIds(ids) });
  return (
    <div className="container py-10">
      <Seo title="Your favorites" description="Planners you've saved." path="/favorites" noindex />
      <h1 className="mb-8 text-3xl font-semibold md:text-4xl">Favorites</h1>
      {!isLoading && !data.length ? (
        <EmptyState icon={<Heart className="h-10 w-10" />} title="Nothing saved yet">
          Tap the heart on any planner to save it here. <Link to="/" className="font-semibold text-foreground underline">Explore planners</Link>
        </EmptyState>
      ) : (
        <ProductGrid products={data} loading={isLoading} />
      )}
    </div>
  );
}
