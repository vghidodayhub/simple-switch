import { supabase } from '@/integrations/supabase/client';

export interface HomepageCategory { id: string; slug: string; parent_id?: string | null; name?: string }
const EXAM_ROOTS = new Set(['exambriefs', 'exam-updates', 'exams', 'upscbriefs', 'education', 'jobs']);
export const EXPLAINER_FILTER = 'tech_meta.not.is.null,tags.cs.{"How It Works"}';

/** Resolve every descendant, not just the immediate children of an exam hub. */
export function homepageCategoryIds(categories: HomepageCategory[]): string[] {
  const blocked = new Set(categories.filter(c => EXAM_ROOTS.has(c.slug.toLowerCase()) ||
    c.name?.startsWith('Jobs/')).map(c => c.id));
  let changed = true;
  while (changed) {
    changed = false;
    for (const c of categories) {
      if (c.parent_id && blocked.has(c.parent_id) && !blocked.has(c.id)) {
        blocked.add(c.id);
        changed = true;
      }
    }
  }
  return categories.filter(c => !blocked.has(c.id)).map(c => c.id);
}

export function isHomepageExplainer(article: { category_id: string; tech_meta?: unknown; tags?: string[] | null }, allowedIds: string[]): boolean {
  return allowedIds.includes(article.category_id) &&
    (article.tech_meta != null || !!article.tags?.includes('How It Works'));
}

/** Apply eligibility before range/count so new exam posts cannot crowd out explainers. */
export async function restrictToHomepageExplainers<T>(query: T): Promise<{ query: T }> {
  const { data, error } = await supabase.from('categories').select('id, slug, name, parent_id');
  if (error) throw error; // Never fall back to the unfiltered feed.
  const ids = homepageCategoryIds(data ?? []);
  // Wrap the thenable builder: returning it directly would execute it before pagination.
  return { query: (query as any).in('category_id', ids).or(EXPLAINER_FILTER) as T };
}