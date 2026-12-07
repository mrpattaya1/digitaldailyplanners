import { Link, useParams } from "react-router-dom";
import { Seo, breadcrumbLd } from "@/components/layout/Seo";
import { Button } from "@/components/ui/button";
import { GUIDES } from "@/data/guides";
import { SITE_URL } from "@/lib/utils";
import NotFound from "./NotFound";

export default function GuidePage() {
  const { slug } = useParams();
  const g = GUIDES.find((x) => x.slug === slug);
  if (!g) return <NotFound />;
  const path = `/guides/${g.slug}`;
  return (
    <article className="container max-w-3xl py-12">
      <Seo
        title={g.title}
        description={g.description}
        path={path}
        type="article"
        jsonLd={[
          {
            "@context": "https://schema.org",
            "@type": "Article",
            headline: g.title,
            description: g.description,
            dateModified: g.updated,
            datePublished: g.updated,
            author: { "@type": "Organization", name: "Digital Daily Planners" },
            publisher: { "@type": "Organization", name: "Digital Daily Planners", logo: { "@type": "ImageObject", url: `${SITE_URL}/favicon.svg` } },
            mainEntityOfPage: `${SITE_URL}${path}`,
          },
          breadcrumbLd([{ name: "Home", path: "/" }, { name: "Guides", path: "/guides" }, { name: g.title, path }]),
        ]}
      />
      <nav aria-label="Breadcrumb" className="mb-4 text-xs text-muted-foreground"><Link to="/" className="hover:underline">Home</Link> / <Link to="/guides" className="hover:underline">Guides</Link></nav>
      <h1 className="text-4xl font-semibold leading-tight md:text-5xl">{g.title}</h1>
      <p className="mt-3 text-sm text-muted-foreground">Updated <time dateTime={g.updated}>{new Date(g.updated).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" })}</time></p>
      <div className="prose prose-neutral mt-8 max-w-none dark:prose-invert prose-headings:font-display prose-h2:text-2xl">
        {g.sections.map((s) => (
          <section key={s.h}>
            <h2>{s.h}</h2>
            {s.p.map((p, i) => <p key={i}>{p}</p>)}
          </section>
        ))}
      </div>
      <div className="mt-12 flex flex-wrap gap-3 rounded-3xl bg-muted/60 p-6">
        <Button asChild><Link to="/c/digital-planners">Browse digital planners</Link></Button>
        <Button asChild variant="outline"><Link to="/sell">Sell your planners</Link></Button>
      </div>
    </article>
  );
}

export function GuidesIndex() {
  return (
    <div className="container max-w-3xl py-12">
      <Seo title="Digital Planner Guides" description="How-to guides for using and selling digital planners." path="/guides" />
      <h1 className="mb-8 text-4xl font-semibold">Guides</h1>
      <ul className="space-y-4">
        {GUIDES.map((g) => (
          <li key={g.slug}><Link to={`/guides/${g.slug}`} className="block rounded-3xl border bg-card p-6 hover:shadow-md">
            <h2 className="text-xl font-semibold">{g.title}</h2>
            <p className="mt-1 text-sm text-muted-foreground">{g.description}</p>
          </Link></li>
        ))}
      </ul>
    </div>
  );
}
