import { Link } from "react-router-dom";
import { Seo } from "@/components/layout/Seo";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="container flex flex-col items-center py-24 text-center">
      <Seo title="Page not found" description="This page doesn't exist." path="/404" noindex />
      <p className="font-display text-8xl font-semibold text-primary">404</p>
      <h1 className="mt-4 text-3xl font-semibold">This page went off-planner</h1>
      <p className="mt-2 text-muted-foreground">The page you're looking for has moved or never existed.</p>
      <Button asChild className="mt-8"><Link to="/">Back to the shop</Link></Button>
    </div>
  );
}
