import { lazy, Suspense } from "react";
import { createBrowserRouter, RouterProvider } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { HelmetProvider } from "react-helmet-async";
import { Toaster } from "sonner";
import { Loader2 } from "lucide-react";
import { AuthProvider } from "@/hooks/useAuth";
import { Layout } from "@/components/layout/Layout";
import { RequireAuth } from "@/components/RequireAuth";
import Home from "@/pages/Home";
import NotFound from "@/pages/NotFound";

// Code-split everything except the home page.
const Search = lazy(() => import("@/pages/Search"));
const Listing = lazy(() => import("@/pages/Listing"));
const Shop = lazy(() => import("@/pages/Shop"));
const Originals = lazy(() => import("@/pages/Originals"));
const Sell = lazy(() => import("@/pages/Sell"));
const Auth = lazy(() => import("@/pages/Auth"));
const UpdatePassword = lazy(() => import("@/pages/UpdatePassword"));
const Library = lazy(() => import("@/pages/Library"));
const Favorites = lazy(() => import("@/pages/Favorites"));
const FaqPage = lazy(() => import("@/pages/FaqPage"));
const GuidePage = lazy(() => import("@/pages/GuidePage"));
const GuidesIndex = lazy(() => import("@/pages/GuidePage").then((m) => ({ default: m.GuidesIndex })));
const Terms = lazy(() => import("@/pages/Legal").then((m) => ({ default: m.Terms })));
const Privacy = lazy(() => import("@/pages/Legal").then((m) => ({ default: m.Privacy })));
const DashboardLayout = lazy(() => import("@/pages/dashboard/DashboardLayout"));
const Overview = lazy(() => import("@/pages/dashboard/Overview"));
const Listings = lazy(() => import("@/pages/dashboard/Listings"));
const ListingEditor = lazy(() => import("@/pages/dashboard/ListingEditor"));
const Payouts = lazy(() => import("@/pages/dashboard/Payouts"));
const Plan = lazy(() => import("@/pages/dashboard/Plan"));
const ShopSettings = lazy(() => import("@/pages/dashboard/ShopSettings"));
const ImportKit = lazy(() => import("@/pages/dashboard/ImportKit"));

const queryClient = new QueryClient({
  defaultOptions: { queries: { staleTime: 60_000, retry: 1, refetchOnWindowFocus: false } },
});

const Loading = () => (
  <div className="grid place-items-center py-32"><Loader2 className="h-8 w-8 animate-spin text-muted-foreground" /></div>
);
const s = (el: React.ReactNode) => <Suspense fallback={<Loading />}>{el}</Suspense>;
const p = (el: React.ReactNode) => s(<RequireAuth>{el}</RequireAuth>);

const router = createBrowserRouter([
  {
    element: <Layout />,
    children: [
      { path: "/", element: <Home /> },
      { path: "/search", element: s(<Search />) },
      { path: "/c/:category", element: s(<Search />) },
      { path: "/listing/:slug", element: s(<Listing />) },
      { path: "/shop/:slug", element: s(<Shop />) },
      { path: "/originals", element: s(<Originals />) },
      { path: "/sell", element: s(<Sell />) },
      { path: "/pricing", element: s(<Sell pricingOnly />) },
      { path: "/auth", element: s(<Auth />) },
      { path: "/auth/update-password", element: p(<UpdatePassword />) },
      { path: "/favorites", element: s(<Favorites />) },
      { path: "/library", element: p(<Library />) },
      { path: "/faq", element: s(<FaqPage />) },
      { path: "/guides", element: s(<GuidesIndex />) },
      { path: "/guides/:slug", element: s(<GuidePage />) },
      { path: "/terms", element: s(<Terms />) },
      { path: "/privacy", element: s(<Privacy />) },
      {
        path: "/dashboard",
        element: p(<DashboardLayout />),
        children: [
          { index: true, element: s(<Overview />) },
          { path: "listings", element: s(<Listings />) },
          { path: "listings/import", element: s(<ImportKit />) },
          { path: "listings/:id", element: s(<ListingEditor />) },
          { path: "payouts", element: s(<Payouts />) },
          { path: "plan", element: s(<Plan />) },
          { path: "shop", element: s(<ShopSettings />) },
        ],
      },
      { path: "*", element: <NotFound /> },
    ],
  },
]);

export default function App() {
  return (
    <HelmetProvider>
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          <RouterProvider router={router} />
          <Toaster position="bottom-center" richColors closeButton />
        </AuthProvider>
      </QueryClientProvider>
    </HelmetProvider>
  );
}
