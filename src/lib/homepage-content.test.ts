import { describe, it, expect, vi } from 'vitest';
const { categoryResult } = vi.hoisted(() => ({ categoryResult: vi.fn() }));
vi.mock('@/integrations/supabase/client', () => ({ supabase: {
  from: () => ({ select: categoryResult }),
} }));
import { homepageCategoryIds, isHomepageExplainer, restrictToHomepageExplainers, EXPLAINER_FILTER } from './homepage-content';

const categories = [
  { id: 'tech', slug: 'technology' },
  { id: 'sport', slug: 'sports' },
  { id: 'web3', slug: 'web3forindia' },
  { id: 'jobs', slug: 'jobs' },
  { id: 'upsc', slug: 'upscbriefs' },
  { id: 'edu', slug: 'education' },
  { id: 'exam', slug: 'exam-updates', parent_id: 'jobs' },
  { id: 'child', slug: 'ssc', parent_id: 'exam' },
  { id: 'grandchild', slug: 'ssc-results', parent_id: 'child' },
];

describe('explainer-only homepage', () => {
  it('excludes exam, UPSC, jobs, education and all descendants independent of ordering', () => {
    expect(homepageCategoryIds([...categories].reverse()).sort()).toEqual(['sport', 'tech', 'web3']);
  });
  it('rejects new exam articles even if they carry a tech marker or explainer tag', () => {
    const allowed = homepageCategoryIds(categories);
    expect(isHomepageExplainer({ category_id: 'exam', tech_meta: {}, tags: ['How It Works'] }, allowed)).toBe(false);
    expect(isHomepageExplainer({ category_id: 'grandchild', tech_meta: {} }, allowed)).toBe(false);
  });
  it('allows diagram-led technology guides and tagged engineering explainers', () => {
    const allowed = homepageCategoryIds(categories);
    expect(isHomepageExplainer({ category_id: 'tech', tech_meta: {} }, allowed)).toBe(true);
    expect(isHomepageExplainer({ category_id: 'sport', tags: ['How It Works'] }, allowed)).toBe(true);
    expect(isHomepageExplainer({ category_id: 'web3', tech_meta: {} }, allowed)).toBe(true);
  });
  it('rejects ordinary news and unclassified content even in technology', () => {
    expect(isHomepageExplainer({ category_id: 'tech', tags: ['AI'] }, homepageCategoryIds(categories))).toBe(false);
  });
  it('restricts the query before pagination and never falls back on category lookup failure', async () => {
    categoryResult.mockResolvedValueOnce({ data: categories, error: null });
    const query = { in: vi.fn().mockReturnThis(), or: vi.fn().mockReturnThis() };
    await restrictToHomepageExplainers(query);
    expect(query.in).toHaveBeenCalledWith('category_id', ['tech', 'sport', 'web3']);
    expect(query.or).toHaveBeenCalledWith(EXPLAINER_FILTER);
    categoryResult.mockResolvedValueOnce({ data: null, error: new Error('offline') });
    await expect(restrictToHomepageExplainers(query)).rejects.toThrow('offline');
  });
  it('keeps a thenable query unexecuted until the caller adds pagination', async () => {
    categoryResult.mockResolvedValueOnce({ data: categories, error: null });
    const query = { in: vi.fn().mockReturnThis(), or: vi.fn().mockReturnThis(), then: vi.fn() };
    const result = await restrictToHomepageExplainers(query);
    expect(result.query).toBe(query);
    expect(query.then).not.toHaveBeenCalled();
  });
});