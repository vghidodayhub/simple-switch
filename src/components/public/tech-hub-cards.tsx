import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Brain, Network, Cloud, Cpu, Workflow, Sparkles, Blocks, ArrowRight, LucideIcon } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { restrictToHomepageExplainers } from '@/lib/homepage-content';

interface Hub {
  slug: string;
  name: string;
  blurb: string;
  icon: LucideIcon;
}

const HUBS: Hub[] = [
  { slug: "ai", name: "AI & Generative AI", blurb: "LLMs, prompting, RAG and agents", icon: Brain },
  { slug: "machine-learning", name: "Machine Learning", blurb: "Python, data, models and deep learning", icon: Network },
  { slug: "cloud-ai", name: "Cloud & DevOps AI", blurb: "AWS, Azure, GCP and MLOps", icon: Cloud },
  { slug: "automation-dev", name: "Automation & Dev", blurb: "RPA, low-code and web dev platforms", icon: Workflow },
  { slug: "iot-edge", name: "IoT & Edge", blurb: "Sensors, embedded and edge computing", icon: Cpu },
  { slug: "emerging-tech", name: "Emerging Tech", blurb: "Quantum, AR/VR, robotics", icon: Sparkles },
  { slug: "web3forindia", name: "Blockchain", blurb: "Web3, smart contracts, crypto basics", icon: Blocks },
];

function useHubCounts() {
  return useQuery({
    queryKey: ["tech-hub-counts"],
    staleTime: 1000 * 60 * 10,
    queryFn: async () => {
      const { data: cats } = await supabase
        .from("categories")
        .select("id, slug")
        .in("slug", HUBS.map((h) => h.slug));
      const counts: Record<string, number> = {};
      await Promise.all(
        (cats ?? []).map(async (c) => {
          const { count } = await supabase
            .from("articles")
            .select("id", { count: "exact", head: true })
            .eq("published", true)
            .eq("category_id", c.id);
          counts[c.slug] = count ?? 0;
        }),
      );
      return counts;
    },
  });
}

export function TechHubCards() {
  const { data: counts } = useHubCounts();
  const { data: guides } = useQuery({
    queryKey: ["latest-tech-guides"],
    staleTime: 1000 * 60 * 10,
    queryFn: async () => {
      const { query } = await restrictToHomepageExplainers(supabase
        .from("articles")
        .select("slug, title")
        .eq("published", true)
        .not("tech_meta", "is", null)
        .order("published_at", { ascending: false })
        .limit(8));
      const { data, error } = await query;
      if (error) throw error;
      return data ?? [];
    },
  });

  return (
    <section className="py-6" aria-labelledby="tech-hub-heading">
      <div className="flex items-end justify-between mb-5">
        <div>
          <h2 id="tech-hub-heading" className="text-2xl font-bold text-foreground">Technology Hub</h2>
          <p className="text-sm text-muted-foreground mt-1">Step-by-step guides with diagrams and code — pick a topic</p>
        </div>
        <Link to="/category/technology" className="text-sm text-primary hover:underline inline-flex items-center gap-1">
          All tech <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-7 gap-3">
        {HUBS.map((hub) => (
          <Link
            key={hub.slug}
            to={`/category/${hub.slug}`}
            className="group rounded-xl border border-border bg-card p-4 transition-all hover:border-primary hover:shadow-md hover:-translate-y-1"
          >
            <div className="w-10 h-10 rounded-lg bg-primary/10 text-primary flex items-center justify-center mb-3 group-hover:bg-primary group-hover:text-primary-foreground transition-colors">
              <hub.icon className="h-5 w-5" />
            </div>
            <h3 className="font-semibold text-sm text-foreground leading-tight">{hub.name}</h3>
            <p className="text-xs text-muted-foreground mt-1 line-clamp-2">{hub.blurb}</p>
            {counts && (
              <p className="text-xs font-medium text-primary mt-2">
                {counts[hub.slug] ? `${counts[hub.slug]} guides` : "Coming soon"}
              </p>
            )}
          </Link>
        ))}
      </div>
      {guides && guides.length > 0 && (
        <div className="mt-5 rounded-xl border border-border bg-card p-4">
          <h3 className="text-sm font-semibold text-foreground mb-3">Latest Tech &amp; AI Guides</h3>
          <ul className="grid gap-2 sm:grid-cols-2">
            {guides.map((g) => (
              <li key={g.slug}>
                <Link to={`/article/${g.slug}`} className="text-sm text-primary hover:underline line-clamp-1">
                  {g.title}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
