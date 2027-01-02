import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { restrictToHomepageExplainers } from '@/lib/homepage-content';

interface Item { id: string; title: string; slug: string; catSlug: string }

/** Latest Web3 tutorials on the homepage — plain internal links to help Google crawl the Web3 section. */
export function Web3Spotlight() {
  const { data } = useQuery({
    queryKey: ["web3-spotlight"],
    staleTime: 1000 * 60 * 10,
    queryFn: async (): Promise<Item[]> => {
      const { data: root } = await supabase.from("categories").select("id").eq("slug", "web3forindia").maybeSingle();
      if (!root) return [];
      const { data: subs } = await supabase.from("categories").select("id, slug").eq("parent_id", root.id);
      const map = new Map((subs ?? []).map((s) => [s.id, s.slug]));
      if (!map.size) return [];
      const { query } = await restrictToHomepageExplainers(supabase
        .from("articles")
        .select("id, title, slug, category_id")
        .eq("published", true)
        .in("category_id", [...map.keys()])
        .order("published_at", { ascending: false })
        .limit(6));
      const { data: arts, error } = await query;
      if (error) throw error;
      return (arts ?? []).map((a) => ({ id: a.id, title: a.title, slug: a.slug, catSlug: map.get(a.category_id as string)! }));
    },
  });

  if (!data?.length) return null;

  return (
    <section className="py-6" aria-labelledby="web3-spotlight-heading">
      <div className="flex items-end justify-between mb-4">
        <h2 id="web3-spotlight-heading" className="text-2xl font-bold text-foreground">Latest in Web3 & Blockchain</h2>
        <Link to="/web3forindia" className="text-sm text-primary hover:underline inline-flex items-center gap-1">
          Web3 for India <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
      <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {data.map((a) => (
          <li key={a.id}>
            <Link
              to={`/web3forindia/${a.catSlug}/${a.slug}`}
              className="block h-full rounded-lg border border-border bg-card p-4 text-sm font-medium text-card-foreground hover:border-primary transition-colors"
            >
              {a.title}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
