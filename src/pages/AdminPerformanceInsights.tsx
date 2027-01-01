import { useState, useEffect, useMemo } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { FunctionsHttpError } from "@supabase/supabase-js";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Skeleton } from "@/components/ui/skeleton";
import { TrendingUp, TrendingDown, MousePointerClick, Eye, Target, BarChart3, Sparkles, ExternalLink, PenSquare, Search, Loader2 } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from "@/components/ui/sheet";
import { toast } from "sonner";
import { SeoModeBanner } from "@/components/admin/insights/seo-mode-banner";
import { IndexingHealthCard } from "@/components/admin/insights/indexing-health-card";
import { GrowthPlanCard } from "@/components/admin/insights/growth-plan-card";
import { WhatWeTriedCard } from "@/components/admin/insights/what-we-tried-card";
import { detectSiteMode, type SignalBundle } from "@/lib/seo-diagnostics";

type GSCRow = { query?: string; page?: string; clicks: number; impressions: number; ctr: number; position: number; clicksDelta?: number; impressionsDelta?: number };

async function getFunctionErrorMessage(error: any) {
  if (error instanceof FunctionsHttpError) {
    const details = await error.context.text();
    try {
      const parsed = JSON.parse(details);
      return parsed.error || parsed.details || details;
    } catch {
      return details || error.message;
    }
  }
  return error?.message || 'Request failed';
}

class GscSelectionRequired extends Error {
  constructor(public candidates: string[]) { super('Choose a verified Search Console property to load your data.'); }
}

async function callGSC(action: string, extra: Record<string, any> = {}) {
  const { data, error } = await supabase.functions.invoke('gsc-performance', { body: { action, ...extra } });
  if (error) {
    throw new Error(await getFunctionErrorMessage(error));
  }
  if (data?.error) throw new Error(data.error);
  if (data?.status === 'selection_required') throw new GscSelectionRequired(data.candidates);
  return data;
}

function pct(cur: number, prev: number) {
  if (!prev) return cur ? 100 : 0;
  return ((cur - prev) / prev) * 100;
}

function KpiCard({ label, value, change, icon: Icon, suffix = "", compareLabel = "prev period" }: any) {
  const up = change >= 0;
  return (
    <Card>
      <CardContent className="p-6">
        <div className="flex items-center justify-between mb-2">
          <span className="text-sm text-muted-foreground">{label}</span>
          <Icon className="h-4 w-4 text-muted-foreground" />
        </div>
        <div className="text-2xl font-bold">{value}{suffix}</div>
        <div className={`flex items-center gap-1 text-xs mt-1 ${up ? 'text-green-600' : 'text-red-600'}`}>
          {up ? <TrendingUp className="h-3 w-3" /> : <TrendingDown className="h-3 w-3" />}
          {Math.abs(change).toFixed(1)}% vs {compareLabel}
        </div>
      </CardContent>
    </Card>
  );
}

type ImplementedRow = { rec_type: string; rec_key: string };

export default function AdminPerformanceInsights() {
  const qc = useQueryClient();
  const [aiLoading, setAiLoading] = useState(false);
  const [aiResult, setAiResult] = useState<any>(null);
  const [aiGeneratedAt, setAiGeneratedAt] = useState<string | null>(null);
  const [aiFromCache, setAiFromCache] = useState(false);
  const [plan, setPlan] = useState<any>(null);
  const [planGeneratedAt, setPlanGeneratedAt] = useState<string | null>(null);
  const [planLoading, setPlanLoading] = useState(false);
  const [windowDays, setWindowDays] = useState<number>(1);
  const windowLabel = windowDays <= 1 ? 'last 24 hours' : windowDays <= 2 ? 'last 48 hours' : `last ${windowDays} days`;

  const staleMs = windowDays <= 2 ? 2 * 60 * 1000 : 10 * 60 * 1000;
  const overview = useQuery({ queryKey: ['gsc', 'overview', windowDays], queryFn: () => callGSC('overview', { windowDays }), staleTime: staleMs });
  const trending = useQuery({ queryKey: ['gsc', 'trending', windowDays], queryFn: () => callGSC('trending', { windowDays }), staleTime: staleMs });
  const topPages = useQuery({ queryKey: ['gsc', 'top-pages', windowDays], queryFn: () => callGSC('top-pages', { windowDays }), staleTime: staleMs });
  const topQueries = useQuery({ queryKey: ['gsc', 'top-queries', windowDays], queryFn: () => callGSC('top-queries', { windowDays }), staleTime: staleMs });
  const lowCtr = useQuery({ queryKey: ['gsc', 'low-ctr', windowDays], queryFn: () => callGSC('low-ctr', { windowDays }), staleTime: staleMs });
  const nearTop = useQuery({ queryKey: ['gsc', 'position-near-top', windowDays], queryFn: () => callGSC('position-near-top', { windowDays }), staleTime: staleMs });

  // Signals layer: indexing verdicts and the internal link graph (cached server-side).
  const indexing = useQuery({ queryKey: ['gsc', 'indexing-sample', 'view'], queryFn: () => callGSC('indexing-sample', { batchSize: 0 }), staleTime: 10 * 60 * 1000 });
  const links = useQuery({ queryKey: ['gsc', 'internal-links'], queryFn: () => callGSC('internal-links'), staleTime: 30 * 60 * 1000 });
  const [sampling, setSampling] = useState(false);

  const runIndexingSample = async () => {
    setSampling(true);
    try {
      await callGSC('indexing-sample', { batchSize: 25 });
      await qc.invalidateQueries({ queryKey: ['gsc', 'indexing-sample', 'view'] });
      toast.success('Indexing sample updated');
    } catch (e: any) {
      toast.error(e?.message || 'Inspection failed');
    } finally {
      setSampling(false);
    }
  };

  // Facts in, verdict out — the diagnostic engine never invents a number.
  const modeVerdict = useMemo(() => {
    if (!overview.data?.current) return null;
    const pages = (topPages.data?.rows || []).map((r: any) => ({
      url: r.page,
      clicks: r.clicks,
      impressions: r.impressions,
      ctr: r.ctr,
      position: r.position,
    }));
    const bundle: SignalBundle = {
      windowDays,
      current: overview.data.current,
      previous: overview.data.previous || { clicks: 0, impressions: 0, avgCtr: 0, avgPosition: 0 },
      totalPublished: indexing.data?.totalPublished || links.data?.totalNodes || pages.length,
      indexing: indexing.data?.totalChecked
        ? { counts: indexing.data.counts || {}, totalChecked: indexing.data.totalChecked }
        : undefined,
      links: links.data
        ? {
            totalNodes: links.data.totalNodes,
            orphanCount: links.data.orphanCount,
            weakCount: links.data.weakCount,
            deadEndCount: links.data.deadEndCount,
          }
        : undefined,
      pages,
    };
    return detectSiteMode(bundle);
  }, [overview.data, topPages.data, indexing.data, links.data, windowDays]);

  const implementedQ = useQuery({
    queryKey: ['gsc', 'implemented'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('gsc_implemented_recommendations')
        .select('rec_type, rec_key');
      if (error) throw error;
      return (data || []) as ImplementedRow[];
    },
  });

  const implementedSet = useMemo(() => {
    const s = new Set<string>();
    (implementedQ.data || []).forEach((r) => s.add(`${r.rec_type}:${r.rec_key}`));
    return s;
  }, [implementedQ.data]);

  const toggleImplemented = async (
    type: 'newArticleIdea' | 'articleToUpdate' | 'titleRewrite',
    key: string,
    title: string,
    payload: any,
  ) => {
    if (!key) return;
    const composite = `${type}:${key}`;
    const isImplemented = implementedSet.has(composite);
    try {
      const { data: userRes } = await supabase.auth.getUser();
      const uid = userRes?.user?.id;
      if (!uid) {
        toast.error('Not signed in');
        return;
      }
      if (isImplemented) {
        const { error } = await supabase
          .from('gsc_implemented_recommendations')
          .delete()
          .eq('rec_type', type)
          .eq('rec_key', key);
        if (error) throw error;
        toast.success('Unmarked');
      } else {
        const { error } = await supabase.from('gsc_implemented_recommendations').insert({
          user_id: uid,
          rec_type: type,
          rec_key: key,
          title,
          payload,
        });
        if (error) throw error;
        toast.success('Marked as implemented — won\'t be suggested again');
      }
      qc.invalidateQueries({ queryKey: ['gsc', 'implemented'] });
    } catch (e: any) {
      toast.error(e.message || 'Failed');
    }
  };

  const generateAI = async () => {
    setAiLoading(true);
    try {
      const allArticles = await callGSC('all-articles', {
        bucket: 'all',
        sortBy: 'opportunity',
        page: 1,
        pageSize: 5000,
        windowDays,
      });

      const articleContext = (allArticles.rows || []).map((a: ArticleRow) => ({
        id: a.id,
        title: a.title,
        url: a.url,
        category: a.category,
        meta_title: a.meta_title,
        meta_description: a.meta_description,
        published_at: a.published_at,
        ageDays: a.ageDays,
        clicks: a.clicks,
        impressions: a.impressions,
        ctr: a.ctr,
        position: a.position,
        clicksDelta: a.clicksDelta,
        opportunityScore: a.opportunityScore,
        hasData: a.hasData,
      }));

      const { data, error } = await supabase.functions.invoke('gsc-ai-recommendations', {
        body: {
          articles: articleContext,
          articleCount: allArticles.total || articleContext.length,
          gscOk: allArticles.gscOk,
          gscError: allArticles.gscError,
          windowDays,
          windowStart: allArticles.windowStart,
          windowEnd: allArticles.windowEnd,
          trending: trending.data?.rows?.slice(0, 20) || [],
          lowCtr: lowCtr.data?.rows?.slice(0, 15) || [],
          nearTop: nearTop.data?.rows?.slice(0, 15) || [],
          force: true,
        },
      });
      if (error) throw new Error(await getFunctionErrorMessage(error));
      if (data?.error) throw new Error(data.error);
      setAiResult(data.recommendations);
      setAiGeneratedAt(data.generatedAt || new Date().toISOString());
      setAiFromCache(false);
      const dropped = data.droppedAsImplemented || 0;
      toast.success(
        `Recommendations generated from ${articleContext.length.toLocaleString()} articles (${windowLabel})` +
          (dropped ? ` — ${dropped} already-implemented suggestion${dropped > 1 ? 's' : ''} removed` : ''),
      );
    } catch (e: any) {
      toast.error(e.message || 'Failed to generate recommendations');
    } finally {
      setAiLoading(false);
    }
  };

  // Free: show the last stored result without spending an AI call.
  const loadLastAI = async (silent = false) => {
    try {
      const { data, error } = await supabase.functions.invoke('gsc-ai-recommendations', { body: { task: 'latest' } });
      if (error) throw new Error(await getFunctionErrorMessage(error));
      if (data?.error) throw new Error(data.error);
      if (!data?.recommendations) {
        if (!silent) toast.info('No previous recommendations stored yet');
        return;
      }
      setAiResult(data.recommendations);
      setAiGeneratedAt(data.generatedAt || null);
      setAiFromCache(true);
      if (!silent) toast.success('Showing the last stored recommendations');
    } catch (e: any) {
      if (!silent) toast.error(e.message || 'Failed to load last result');
    }
  };

  useEffect(() => {
    loadLastAI(true);
    loadPlan(false, true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // 14-day plan: the app supplies mode + evidence, the model only sequences it.
  const loadPlan = async (force: boolean, silent = false) => {
    if (force) setPlanLoading(true);
    try {
      const candidates = (topPages.data?.rows || []).slice(0, 60).map((r: any) => ({
        url: r.page,
        clicks: r.clicks,
        impressions: r.impressions,
        ctr: Number((r.ctr * 100).toFixed(2)),
        position: Number(r.position?.toFixed(1)),
      }));
      const { data, error } = await supabase.functions.invoke('gsc-ai-recommendations', {
        body: {
          task: 'plan',
          force,
          windowDays,
          mode: modeVerdict?.mode || 'GROWTH',
          verdict: modeVerdict,
          evidence: modeVerdict?.evidence || [],
          candidates,
        },
      });
      if (error) throw new Error(await getFunctionErrorMessage(error));
      if (data?.error) throw new Error(data.error);
      setPlan(data.plan || null);
      setPlanGeneratedAt(data.generatedAt || null);
    } catch (e: any) {
      if (!silent) toast.error(e.message || 'Failed to build the plan');
    } finally {
      setPlanLoading(false);
    }
  };



  const anyError = [overview, trending, topPages, topQueries, lowCtr, nearTop].find(q => q.error);
  const cur = overview.data?.current;
  const prev = overview.data?.previous;

  const isDone = (type: string, key: string) => implementedSet.has(`${type}:${key}`);

  return (
    <div className="p-6 space-y-6 max-w-7xl mx-auto">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-3xl font-bold">Performance Insights</h1>
          <p className="text-muted-foreground">Google Search Console data + AI-driven content strategy ({windowLabel})</p>
        </div>
        <div className="flex items-center gap-3 flex-wrap">
          <div className="flex items-center gap-1 rounded-md border p-1">
            {[{ d: 1, label: '24h' }, { d: 2, label: '48h' }, { d: 7, label: '7d' }, { d: 28, label: '28d' }].map((opt) => (
              <Button
                key={opt.d}
                size="sm"
                variant={windowDays === opt.d ? 'default' : 'ghost'}
                onClick={() => setWindowDays(opt.d)}
              >
                {opt.label}
              </Button>
            ))}
          </div>
          <Button variant="outline" onClick={() => loadLastAI(false)} disabled={aiLoading} className="gap-2">
            Show last result
          </Button>
          <Button onClick={generateAI} disabled={aiLoading || !trending.data} className="gap-2">
            <Sparkles className="h-4 w-4" />
            {aiLoading ? 'Analyzing…' : 'Generate AI Recommendations'}
          </Button>
        </div>
      </div>

      {windowDays <= 2 && (
        <p className="text-xs text-muted-foreground">
          Real-time window: Search Console data for the last 1–2 days is still settling, so volumes look small — use it to spot what's moving right now and publish fast.
        </p>
      )}

      {anyError && (
        <Card className="border-destructive">
          <CardContent className="p-4 text-sm text-destructive">
            Failed to load GSC data: {(anyError.error as Error).message}.
            {anyError.error instanceof GscSelectionRequired && (
              <Select onValueChange={async (siteUrl) => {
                try {
                  await callGSC('select-property', { siteUrl });
                  await qc.invalidateQueries({ queryKey: ['gsc'] });
                } catch (error) { toast.error((error as Error).message); }
              }}>
                <SelectTrigger aria-label="Search Console property" className="mt-3">
                  <SelectValue placeholder="Choose a verified property" />
                </SelectTrigger>
                <SelectContent>
                  {anyError.error.candidates.map(site => <SelectItem key={site} value={site}>{site}</SelectItem>)}
                </SelectContent>
              </Select>
            )}
          </CardContent>
        </Card>
      )}

      <SeoModeBanner verdict={modeVerdict} loading={overview.isLoading} windowLabel={windowLabel} />

      <IndexingHealthCard
        data={indexing.data}
        loading={indexing.isLoading}
        sampling={sampling}
        onSample={runIndexingSample}
        siteUrl={indexing.data?.siteUrl}
      />

      <GrowthPlanCard
        plan={plan}
        mode={modeVerdict?.mode}
        generatedAt={planGeneratedAt}
        loading={planLoading}
        disabled={!overview.data}
        onGenerate={() => loadPlan(true)}
      />


      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {overview.isLoading || !cur ? (
          Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-28" />)
        ) : (
          <>
            <KpiCard label="Clicks" value={cur.clicks.toLocaleString()} change={pct(cur.clicks, prev.clicks)} icon={MousePointerClick} compareLabel={`prev ${windowDays}d`} />
            <KpiCard label="Impressions" value={cur.impressions.toLocaleString()} change={pct(cur.impressions, prev.impressions)} icon={Eye} compareLabel={`prev ${windowDays}d`} />
            <KpiCard label="Avg CTR" value={(cur.avgCtr * 100).toFixed(2)} suffix="%" change={pct(cur.avgCtr, prev.avgCtr)} icon={Target} compareLabel={`prev ${windowDays}d`} />
            <KpiCard label="Avg Position" value={cur.avgPosition.toFixed(1)} change={-pct(cur.avgPosition, prev.avgPosition)} icon={BarChart3} compareLabel={`prev ${windowDays}d`} />
          </>
        )}
      </div>

      {aiResult && (
        <Card className="border-primary/40">
          <CardHeader>
            <CardTitle className="flex items-center gap-2"><Sparkles className="h-5 w-5 text-primary" /> AI Recommendations</CardTitle>
            <CardDescription>
              Tick a box to mark something as implemented — it won't be suggested again.
              {aiGeneratedAt && (
                <span className="block mt-1">
                  {aiFromCache ? 'Last generated' : 'Generated'} {new Date(aiGeneratedAt).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })} IST
                  {aiFromCache ? ' · click Generate AI Recommendations for a fresh run' : ''}
                </span>
              )}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            {aiResult.newArticleIdeas?.length > 0 && (
              <div>
                <h3 className="font-semibold mb-2">📝 New articles to write</h3>
                <div className="space-y-2">
                  {aiResult.newArticleIdeas.map((idea: any, i: number) => {
                    const key = idea.title || '';
                    const done = isDone('newArticleIdea', key);
                    return (
                      <div key={i} className={`p-3 border rounded-lg flex items-start gap-3 ${done ? 'opacity-60 bg-muted/40' : ''}`}>
                        <Checkbox
                          checked={done}
                          onCheckedChange={() => toggleImplemented('newArticleIdea', key, idea.title, idea)}
                          className="mt-1"
                        />
                        <div className="flex-1">
                          <div className={`font-medium ${done ? 'line-through' : ''}`}>{idea.title}</div>
                          <div className="text-xs text-muted-foreground mt-1">
                            <Badge variant="secondary" className="mr-2">{idea.targetKeyword}</Badge>
                            ~{idea.expectedClicks} clicks/mo · {idea.whyItWillRank}
                          </div>
                          {idea.suggestedPublishAtLocal && (
                            <div className="text-xs mt-1 flex items-center gap-1 text-primary">
                              🕒 <span className="font-medium">Publish at:</span> {idea.suggestedPublishAtLocal}
                              {idea.timingReason && <span className="text-muted-foreground">— {idea.timingReason}</span>}
                            </div>
                          )}
                        </div>
                        <Button asChild size="sm" variant="outline">
                          <Link to={`/admin/articles/new?title=${encodeURIComponent(idea.title)}&keyword=${encodeURIComponent(idea.targetKeyword)}${idea.suggestedPublishAt ? `&schedule=${encodeURIComponent(idea.suggestedPublishAt)}` : ''}`}>
                            <PenSquare className="h-3 w-3 mr-1" /> Write
                          </Link>
                        </Button>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
            {aiResult.articlesToUpdate?.length > 0 && (
              <div>
                <h3 className="font-semibold mb-2">🔄 Articles to refresh</h3>
                <div className="space-y-2">
                  {aiResult.articlesToUpdate.map((a: any, i: number) => {
                    const key = a.currentUrl || '';
                    const done = isDone('articleToUpdate', key);
                    return (
                      <div key={i} className={`p-3 border rounded-lg flex items-start gap-3 ${done ? 'opacity-60 bg-muted/40' : ''}`}>
                        <Checkbox
                          checked={done}
                          onCheckedChange={() => toggleImplemented('articleToUpdate', key, a.currentUrl, a)}
                          className="mt-1"
                        />
                        <div className="flex-1">
                          <a href={a.currentUrl} target="_blank" rel="noreferrer" className={`font-medium text-primary inline-flex items-center gap-1 ${done ? 'line-through' : ''}`}>
                            {a.currentUrl} <ExternalLink className="h-3 w-3" />
                          </a>
                          <div className="text-sm mt-1">{a.whatToAdd}</div>
                          <div className="text-xs text-muted-foreground mt-1">Keywords: {(a.targetKeywords || []).join(', ')}</div>
                          {a.suggestedUpdateAtLocal && (
                            <div className="text-xs mt-1 text-primary">
                              🕒 <span className="font-medium">Update at:</span> {a.suggestedUpdateAtLocal}
                              {a.timingReason && <span className="text-muted-foreground"> — {a.timingReason}</span>}
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
            {aiResult.titleRewrites?.length > 0 && (
              <div>
                <h3 className="font-semibold mb-2">✏️ Title/meta rewrites</h3>
                <div className="space-y-2">
                  {aiResult.titleRewrites.map((r: any, i: number) => {
                    const key = r.page || '';
                    const done = isDone('titleRewrite', key);
                    return (
                      <div key={i} className={`p-3 border rounded-lg flex items-start gap-3 ${done ? 'opacity-60 bg-muted/40' : ''}`}>
                        <Checkbox
                          checked={done}
                          onCheckedChange={() => toggleImplemented('titleRewrite', key, r.page, r)}
                          className="mt-1"
                        />
                        <div className="flex-1">
                          <a href={r.page} target="_blank" rel="noreferrer" className="text-xs text-primary inline-flex items-center gap-1">{r.page} <ExternalLink className="h-3 w-3" /></a>
                          <div className="text-xs text-muted-foreground mt-1">Issue: {r.currentIssue}</div>
                          <div className={`text-sm mt-2 ${done ? 'line-through' : ''}`}><span className="font-medium">New title:</span> {r.suggestedTitle}</div>
                          <div className={`text-sm ${done ? 'line-through' : ''}`}><span className="font-medium">New meta:</span> {r.suggestedMeta}</div>
                          {r.suggestedUpdateAtLocal && (
                            <div className="text-xs mt-2 text-primary">
                              🕒 <span className="font-medium">Apply at:</span> {r.suggestedUpdateAtLocal}
                              {r.timingReason && <span className="text-muted-foreground"> — {r.timingReason}</span>}
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      <Tabs defaultValue="trending">
        <TabsList className="flex-wrap h-auto">
          <TabsTrigger value="trending">🔥 Trending ({trending.data?.windowDays ?? windowDays}d)</TabsTrigger>
          <TabsTrigger value="all">📚 All Articles</TabsTrigger>
          <TabsTrigger value="queries">Top Queries</TabsTrigger>
          <TabsTrigger value="pages">Top Pages</TabsTrigger>
          <TabsTrigger value="lowctr">Low CTR opportunities</TabsTrigger>
          <TabsTrigger value="neartop">Push to page 1</TabsTrigger>
        </TabsList>

        <TabsContent value="trending">
          <Card>
            <CardHeader>
              <CardTitle>Trending queries ({windowLabel} vs previous equivalent period)</CardTitle>
              <CardDescription>Biggest movers — write articles targeting these now</CardDescription>
            </CardHeader>
            <CardContent>
              <QueryTable rows={trending.data?.rows} loading={trending.isLoading} showDelta withWriteCTA />
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="all">
          <AllArticlesPanel windowDays={windowDays} />
        </TabsContent>

        <TabsContent value="queries">
          <Card>
            <CardHeader><CardTitle>Top queries ({windowLabel})</CardTitle></CardHeader>
            <CardContent><QueryTable rows={topQueries.data?.rows} loading={topQueries.isLoading} /></CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="pages">
          <Card>
            <CardHeader><CardTitle>Top performing pages ({windowLabel})</CardTitle></CardHeader>
            <CardContent><PageTable rows={topPages.data?.rows} loading={topPages.isLoading} /></CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="lowctr">
          <Card>
            <CardHeader>
              <CardTitle>Low CTR opportunities</CardTitle>
              <CardDescription>{windowDays <= 2 ? '10+' : '100+'} impressions, CTR &lt; 2% — rewrite titles &amp; meta</CardDescription>
            </CardHeader>
            <CardContent><PageQueryTable rows={lowCtr.data?.rows} loading={lowCtr.isLoading} /></CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="neartop">
          <Card>
            <CardHeader>
              <CardTitle>Almost on page 1</CardTitle>
              <CardDescription>Position 8–20 — boost on-page SEO and internal links</CardDescription>
            </CardHeader>
            <CardContent><PageQueryTable rows={nearTop.data?.rows} loading={nearTop.isLoading} /></CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      <WhatWeTriedCard />
    </div>
  );
}

function QueryTable({ rows, loading, showDelta, withWriteCTA }: { rows?: GSCRow[]; loading: boolean; showDelta?: boolean; withWriteCTA?: boolean }) {
  if (loading) return <Skeleton className="h-64" />;
  if (!rows?.length) return <p className="text-sm text-muted-foreground">No data</p>;
  return (
    <div className="overflow-x-auto">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Query</TableHead>
            <TableHead className="text-right">Clicks</TableHead>
            {showDelta && <TableHead className="text-right">Δ Clicks</TableHead>}
            <TableHead className="text-right">Impressions</TableHead>
            <TableHead className="text-right">CTR</TableHead>
            <TableHead className="text-right">Pos</TableHead>
            {withWriteCTA && <TableHead></TableHead>}
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.slice(0, 30).map((r, i) => (
            <TableRow key={i}>
              <TableCell className="font-medium max-w-md truncate">{r.query}</TableCell>
              <TableCell className="text-right">{r.clicks}</TableCell>
              {showDelta && (
                <TableCell className={`text-right ${(r.clicksDelta || 0) > 0 ? 'text-green-600' : (r.clicksDelta || 0) < 0 ? 'text-red-600' : ''}`}>
                  {(r.clicksDelta || 0) > 0 ? '+' : ''}{r.clicksDelta}
                </TableCell>
              )}
              <TableCell className="text-right">{r.impressions}</TableCell>
              <TableCell className="text-right">{(r.ctr * 100).toFixed(1)}%</TableCell>
              <TableCell className="text-right">{r.position.toFixed(1)}</TableCell>
              {withWriteCTA && (
                <TableCell>
                  <Button asChild size="sm" variant="ghost">
                    <Link to={`/admin/articles/new?title=${encodeURIComponent(r.query || '')}&keyword=${encodeURIComponent(r.query || '')}`}>
                      <PenSquare className="h-3 w-3" />
                    </Link>
                  </Button>
                </TableCell>
              )}
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}

function PageTable({ rows, loading }: { rows?: GSCRow[]; loading: boolean }) {
  if (loading) return <Skeleton className="h-64" />;
  if (!rows?.length) return <p className="text-sm text-muted-foreground">No data</p>;
  return (
    <div className="overflow-x-auto">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Page</TableHead>
            <TableHead className="text-right">Clicks</TableHead>
            <TableHead className="text-right">Impr.</TableHead>
            <TableHead className="text-right">CTR</TableHead>
            <TableHead className="text-right">Pos</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.slice(0, 30).map((r, i) => (
            <TableRow key={i}>
              <TableCell className="max-w-md truncate">
                <a href={r.page} target="_blank" rel="noreferrer" className="text-primary inline-flex items-center gap-1">
                  {r.page?.replace(/^https?:\/\/[^/]+/, '')} <ExternalLink className="h-3 w-3" />
                </a>
              </TableCell>
              <TableCell className="text-right">{r.clicks}</TableCell>
              <TableCell className="text-right">{r.impressions}</TableCell>
              <TableCell className="text-right">{(r.ctr * 100).toFixed(1)}%</TableCell>
              <TableCell className="text-right">{r.position.toFixed(1)}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}

// ─────────────── All Articles Panel ───────────────
type ArticleRow = {
  id: string;
  slug: string;
  title: string;
  meta_title: string | null;
  meta_description: string | null;
  excerpt: string | null;
  published_at: string;
  category: string | null;
  url: string;
  clicks: number;
  impressions: number;
  ctr: number;
  position: number;
  clicksDelta: number;
  ageDays: number;
  hasData: boolean;
  opportunityScore: number;
};

function AllArticlesPanel({ windowDays = 28 }: { windowDays?: number }) {
  const [search, setSearch] = useState("");
  const [bucket, setBucket] = useState<string>("all");
  const [sortBy, setSortBy] = useState<string>("opportunity");
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<ArticleRow | null>(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiRec, setAiRec] = useState<any>(null);
  const pageSize = 25;

  const q = useQuery({
    queryKey: ["gsc", "all-articles", search, bucket, sortBy, page, windowDays],
    queryFn: () => callGSC("all-articles", { search, bucket, sortBy, page, pageSize, windowDays }),
    staleTime: windowDays <= 2 ? 2 * 60 * 1000 : 5 * 60 * 1000,
  });

  const rows: ArticleRow[] = q.data?.rows || [];
  const total = q.data?.total || 0;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  const openArticle = async (row: ArticleRow) => {
    setSelected(row);
    setAiRec(null);
    setAiLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke("gsc-ai-recommendations", {
        body: {
          task: "per-article",
          windowDays,
          article: {
            id: row.id,
            slug: row.slug,
            title: row.title,
            url: row.url,
            category: row.category,
            meta_title: row.meta_title,
            meta_description: row.meta_description,
            excerpt: row.excerpt,
            published_at: row.published_at,
            metrics: {
              clicks: row.clicks,
              impressions: row.impressions,
              ctr: row.ctr,
              position: row.position,
              clicksDelta: row.clicksDelta,
              ageDays: row.ageDays,
              hasData: row.hasData,
            },
          },
        },
      });
      if (error) throw error;
      if (data?.error) throw new Error(data.error);
      setAiRec(data.recommendation);
    } catch (e: any) {
      toast.error(e.message || "Failed to generate suggestions");
    } finally {
      setAiLoading(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>All Articles — per-article suggestions</CardTitle>
        <CardDescription>
          Covers every published article, including zero-impression ones. AI suggests title/meta/content changes tailored to each article's GSC signals.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex flex-wrap gap-2 items-center">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search title…"
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(1); }}
              className="pl-8"
            />
          </div>
          <Select value={bucket} onValueChange={(v) => { setBucket(v); setPage(1); }}>
            <SelectTrigger className="w-[180px]"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All articles</SelectItem>
              <SelectItem value="zero-traffic">Zero traffic</SelectItem>
              <SelectItem value="low-ctr">Low CTR</SelectItem>
              <SelectItem value="near-top-10">Near top 10</SelectItem>
              <SelectItem value="declining">Declining</SelectItem>
              <SelectItem value="new-no-data">Recently published, no data</SelectItem>
            </SelectContent>
          </Select>
          <Select value={sortBy} onValueChange={setSortBy}>
            <SelectTrigger className="w-[170px]"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="opportunity">Opportunity score</SelectItem>
              <SelectItem value="impressions">Impressions</SelectItem>
              <SelectItem value="clicks">Clicks</SelectItem>
              <SelectItem value="ctr">CTR</SelectItem>
              <SelectItem value="position">Position</SelectItem>
              <SelectItem value="publishedAt">Recently published</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {q.isLoading ? (
          <Skeleton className="h-96" />
        ) : q.error ? (
          <p className="text-sm text-destructive">Failed: {(q.error as Error).message}</p>
        ) : (
          <>
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Article</TableHead>
                    <TableHead className="text-right">Impr.</TableHead>
                    <TableHead className="text-right">Clicks</TableHead>
                    <TableHead className="text-right">CTR</TableHead>
                    <TableHead className="text-right">Pos</TableHead>
                    <TableHead className="text-right">Opp.</TableHead>
                    <TableHead></TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {rows.map((r) => (
                    <TableRow key={r.id}>
                      <TableCell className="max-w-md">
                        <div className="font-medium text-sm truncate">{r.title}</div>
                        <div className="text-xs text-muted-foreground flex gap-2 items-center">
                          {r.category && <Badge variant="outline" className="text-[10px] h-4">{r.category}</Badge>}
                          <span>{r.ageDays}d ago</span>
                          {!r.hasData && <Badge variant="secondary" className="text-[10px] h-4">no GSC data</Badge>}
                        </div>
                      </TableCell>
                      <TableCell className="text-right text-sm">{r.impressions}</TableCell>
                      <TableCell className="text-right text-sm">{r.clicks}</TableCell>
                      <TableCell className="text-right text-sm">{(r.ctr * 100).toFixed(1)}%</TableCell>
                      <TableCell className="text-right text-sm">{r.position ? r.position.toFixed(1) : '—'}</TableCell>
                      <TableCell className="text-right text-sm font-semibold">{r.opportunityScore}</TableCell>
                      <TableCell>
                        <div className="flex gap-1 justify-end">
                          <Button size="sm" variant="outline" onClick={() => openArticle(r)} className="h-7">
                            <Sparkles className="h-3 w-3 mr-1" /> AI
                          </Button>
                          <Button asChild size="sm" variant="ghost" className="h-7">
                            <Link to={`/admin/articles/${r.id}/edit`}><PenSquare className="h-3 w-3" /></Link>
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>

            <div className="flex items-center justify-between text-sm">
              <span className="text-muted-foreground">{total} articles • page {page} of {totalPages}</span>
              <div className="flex gap-2">
                <Button size="sm" variant="outline" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>Prev</Button>
                <Button size="sm" variant="outline" disabled={page >= totalPages} onClick={() => setPage((p) => p + 1)}>Next</Button>
              </div>
            </div>
          </>
        )}

        <Sheet open={!!selected} onOpenChange={(o) => { if (!o) setSelected(null); }}>
          <SheetContent className="w-full sm:max-w-xl overflow-y-auto">
            {selected && (
              <>
                <SheetHeader>
                  <SheetTitle className="text-base">{selected.title}</SheetTitle>
                  <SheetDescription className="text-xs">
                    {selected.impressions} impr · {selected.clicks} clicks · {(selected.ctr * 100).toFixed(1)}% CTR · pos {selected.position ? selected.position.toFixed(1) : '—'}
                  </SheetDescription>
                </SheetHeader>
                <div className="mt-4 space-y-4">
                  {aiLoading && (
                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                      <Loader2 className="h-4 w-4 animate-spin" /> Generating suggestions…
                    </div>
                  )}
                  {aiRec && (
                    <>
                      <div className="flex gap-2 items-center">
                        <Badge variant={aiRec.priority === 'high' ? 'destructive' : aiRec.priority === 'medium' ? 'default' : 'secondary'}>
                          {aiRec.priority} priority
                        </Badge>
                      </div>
                      <RecBlock label="Diagnosis" value={aiRec.diagnosis} />
                      <RecBlock label="Rewrite title" value={aiRec.titleRewrite} copyable />
                      <RecBlock label="Rewrite meta description" value={aiRec.metaRewrite} copyable />
                      {aiRec.contentAdditions?.length > 0 && (
                        <div>
                          <div className="text-xs font-semibold uppercase text-muted-foreground mb-1">Content to add</div>
                          <ul className="list-disc pl-5 text-sm space-y-1">
                            {aiRec.contentAdditions.map((c: string, i: number) => <li key={i}>{c}</li>)}
                          </ul>
                        </div>
                      )}
                      {aiRec.keywordTargets?.length > 0 && (
                        <div>
                          <div className="text-xs font-semibold uppercase text-muted-foreground mb-1">Keyword targets</div>
                          <div className="flex flex-wrap gap-1">
                            {aiRec.keywordTargets.map((k: string, i: number) => <Badge key={i} variant="outline">{k}</Badge>)}
                          </div>
                        </div>
                      )}
                      {aiRec.internalLinkTargets?.length > 0 && (
                        <div>
                          <div className="text-xs font-semibold uppercase text-muted-foreground mb-1">Internal link topics</div>
                          <div className="flex flex-wrap gap-1">
                            {aiRec.internalLinkTargets.map((k: string, i: number) => <Badge key={i} variant="secondary">{k}</Badge>)}
                          </div>
                        </div>
                      )}
                      {aiRec.quickWins?.length > 0 && (
                        <div>
                          <div className="text-xs font-semibold uppercase text-muted-foreground mb-1">Quick wins</div>
                          <ul className="list-disc pl-5 text-sm space-y-1">
                            {aiRec.quickWins.map((c: string, i: number) => <li key={i}>{c}</li>)}
                          </ul>
                        </div>
                      )}
                      <div className="pt-2 flex gap-2 border-t">
                        <Button asChild size="sm">
                          <Link to={`/admin/articles/${selected.id}/edit`}>
                            <PenSquare className="h-3 w-3 mr-1" /> Open article
                          </Link>
                        </Button>
                        <Button asChild size="sm" variant="outline">
                          <a href={selected.url} target="_blank" rel="noreferrer">
                            <ExternalLink className="h-3 w-3 mr-1" /> View live
                          </a>
                        </Button>
                      </div>
                    </>
                  )}
                </div>
              </>
            )}
          </SheetContent>
        </Sheet>
      </CardContent>
    </Card>
  );
}

function RecBlock({ label, value, copyable }: { label: string; value?: string; copyable?: boolean }) {
  if (!value) return null;
  return (
    <div>
      <div className="flex items-center justify-between mb-1">
        <div className="text-xs font-semibold uppercase text-muted-foreground">{label}</div>
        {copyable && (
          <Button size="sm" variant="ghost" className="h-6 text-xs" onClick={() => { navigator.clipboard.writeText(value); toast.success('Copied'); }}>Copy</Button>
        )}
      </div>
      <p className="text-sm">{value}</p>
    </div>
  );
}

function PageQueryTable({ rows, loading }: { rows?: GSCRow[]; loading: boolean }) {
  if (loading) return <Skeleton className="h-64" />;
  if (!rows?.length) return <p className="text-sm text-muted-foreground">No opportunities found</p>;
  return (
    <div className="overflow-x-auto">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Page</TableHead>
            <TableHead>Query</TableHead>
            <TableHead className="text-right">Impr.</TableHead>
            <TableHead className="text-right">CTR</TableHead>
            <TableHead className="text-right">Pos</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((r, i) => (
            <TableRow key={i}>
              <TableCell className="max-w-xs truncate">
                <a href={r.page} target="_blank" rel="noreferrer" className="text-primary text-xs">{r.page?.replace(/^https?:\/\/[^/]+/, '')}</a>
              </TableCell>
              <TableCell className="max-w-xs truncate text-sm">{r.query}</TableCell>
              <TableCell className="text-right">{r.impressions}</TableCell>
              <TableCell className="text-right">{(r.ctr * 100).toFixed(2)}%</TableCell>
              <TableCell className="text-right">{r.position.toFixed(1)}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
