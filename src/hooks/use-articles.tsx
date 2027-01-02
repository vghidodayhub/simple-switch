import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { restrictToHomepageExplainers } from '@/lib/homepage-content';

export interface Article {
  id: string;
  title: string;
  slug: string;
  content: string;
  excerpt: string | null;
  summary: string | null;
  author: string;
  author_id: string | null;
  image_url: string | null;
  published: boolean;
  featured: boolean;
  views_count: number;
  likes_count: number;
  shares_count: number;
  comments_count: number;
  reading_time: number;
  meta_title: string | null;
  meta_description: string | null;
  tags: string[] | null;
  seo_keywords: string[] | null;
  category_id: string;
  created_at: string;
  updated_at: string;
  published_at: string | null;
  categories?: {
    id: string;
    name: string;
    slug: string;
    color: string;
    description: string | null;
    parent_id?: string | null;
  };
  public_profiles?: {
    username: string;
    full_name: string | null;
    linkedin_url?: string | null;
    author_bio?: string | null;
    job_title?: string | null;
  };
  profiles?: {
    username: string;
    full_name: string | null;
  };
}

export const useArticles = (categorySlug?: string, page = 1, limit = 12, sortOrder?: 'oldest' | 'newest', requireImage = false, homepageOnly = false) => {
  return useQuery({
    queryKey: ["articles", categorySlug, page, limit, sortOrder, requireImage, homepageOnly],
    queryFn: async () => {
      // Get web3forindia and upscbriefs categories to exclude from main homepage
      const [{ data: web3Category }, { data: upscCategory }] = await Promise.all([
        supabase.from('categories').select('id').eq('slug', 'web3forindia').maybeSingle(),
        supabase.from('categories').select('id').eq('slug', 'upscbriefs').maybeSingle()
      ]);
      let query = supabase
        .from("articles")
        .select(`
          id,
          title,
          slug,
          excerpt,
          content,
          image_url,
          published_at,
          created_at,
          updated_at,
          reading_time,
          views_count,
          likes_count,
          tags,
          author,
          author_id,
          categories:category_id (
            id,
            name,
            slug,
            color,
            description,
            parent_id
          )
        `, { count: 'exact' })
        .eq("published", true)
        .order("published_at", { ascending: sortOrder === 'oldest' });

      if (categorySlug) {
        // Get the category and its subcategories
        const { data: categoryData } = await supabase
          .from("categories")
          .select("id, subcategories:categories!parent_id(id)")
          .eq("slug", categorySlug)
          .maybeSingle();
        
        if (categoryData) {
          // Include both parent category and all subcategories
          const categoryIds = [categoryData.id];
          const subcategories = categoryData.subcategories as any;
          if (Array.isArray(subcategories) && subcategories.length > 0) {
            categoryIds.push(...subcategories.map((sub: any) => sub.id));
          }
          query = query.in("category_id", categoryIds);
        }
      } else {
        // Exclude Web3 and UPSC articles from main homepage
        const excludeCategoryIds: string[] = [];
        
        if (web3Category) {
          const { data: web3Subcategories } = await supabase
            .from('categories')
            .select('id')
            .eq('parent_id', web3Category.id);
          excludeCategoryIds.push(web3Category.id, ...(web3Subcategories || []).map(c => c.id));
        }
        
        if (upscCategory) {
          const { data: upscSubcategories } = await supabase
            .from('categories')
            .select('id')
            .eq('parent_id', upscCategory.id);
          excludeCategoryIds.push(upscCategory.id, ...(upscSubcategories || []).map(c => c.id));
        }
        
        if (excludeCategoryIds.length > 0) {
          query = query.not('category_id', 'in', `(${excludeCategoryIds.join(',')})`);
        }
      }

      if (requireImage) {
        query = query.not('image_url', 'is', null).neq('image_url', '');
      }

      if (homepageOnly) ({ query } = await restrictToHomepageExplainers(query));

      const from = (page - 1) * limit;
      const to = from + limit - 1;
      
      const { data, error, count } = await query.range(from, to);

      if (error) throw error;
      
      // Enrich with public author profiles without touching restricted profiles table
      const authorIds = Array.from(new Set((data || []).map((a: any) => a.author_id).filter(Boolean)));
      let authorsMap = new Map<string, { username: string; full_name: string | null }>();
      if (authorIds.length > 0) {
        try {
          const { data: authors } = await supabase
            .from("public_profiles")
            .select("id, username, full_name")
            .in("id", authorIds as string[]);
          (authors || []).forEach((p: any) => {
            authorsMap.set(p.id, { username: p.username, full_name: p.full_name });
          });
        } catch (error) {
          console.warn("Could not fetch author profiles:", error);
        }
      }

      const articles = (data || []).map((a: any) => {
        const author = a.author_id ? authorsMap.get(a.author_id) : undefined;
        return {
          ...a,
          public_profiles: author,
          profiles: author, // for backward compatibility
        };
      });

      return {
        articles: articles as Article[],
        totalCount: count || 0,
        totalPages: Math.ceil((count || 0) / limit),
        currentPage: page
      };
    },
    staleTime: 1000 * 60 * 2, // Cache for 2 minutes
    gcTime: 1000 * 60 * 5, // Keep in cache for 5 minutes
  });
};

export const useArticle = (slug: string) => {
  return useQuery({
    queryKey: ["article", slug],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("articles")
        .select(`
          *,
          categories:category_id (
            id,
            name,
            slug,
            color,
            description,
            parent_id,
            parent:parent_id (
              id,
              slug,
              name
            )
          )
        `)
        .eq("slug", slug)
        .eq("published", true)
        .single();

      if (error) throw error;

      // Fetch author public profile
      let authorProfile: Article['public_profiles'] | undefined = undefined;
      if (data.author_id) {
        try {
          const { data: author } = await supabase
            .from("public_profiles")
            .select("id, username, full_name, linkedin_url, author_bio, job_title")
            .eq("id", data.author_id)
            .maybeSingle();
          if (author) {
            authorProfile = author;
          }
        } catch (error) {
          console.warn("Could not fetch author profile:", error);
        }
      }

      // Increment view count (best-effort)
      await supabase
        .from("articles")
        .update({ views_count: (data.views_count || 0) + 1 })
        .eq("id", data.id);

      const article = {
        ...data,
        public_profiles: authorProfile,
        profiles: authorProfile, // backward compatibility
      } as Article;

      return article;
    },
    staleTime: 1000 * 60 * 5, // Cache article for 5 minutes
    gcTime: 1000 * 60 * 10, // Keep in cache for 10 minutes
  });
};

export const useRelatedArticles = (articleId: string, categoryId: string, tags: string[] = []) => {
  return useQuery({
    queryKey: ["related-articles", articleId, categoryId, tags],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("articles")
        .select(`
          id,
          title,
          slug,
          excerpt,
          image_url,
          published_at,
          reading_time,
          author,
          author_id,
          categories:category_id (
            id,
            name,
            slug,
            color
          )
        `)
        .eq("published", true)
        .neq("id", articleId)
        .eq("category_id", categoryId)
        .order("published_at", { ascending: false })
        .limit(3);

      if (error) throw error;
      const authorIds = Array.from(new Set((data || []).map((a: any) => a.author_id).filter(Boolean)));
      let authorsMap = new Map<string, { username: string; full_name: string | null }>();
      if (authorIds.length > 0) {
        try {
          const { data: authors } = await supabase
            .from("public_profiles")
            .select("id, username, full_name")
            .in("id", authorIds as string[]);
          (authors || []).forEach((p: any) => {
            authorsMap.set(p.id, { username: p.username, full_name: p.full_name });
          });
        } catch (error) {
          console.warn("Could not fetch author profiles:", error);
        }
      }

      const enriched = (data || []).map((a: any) => ({
        ...a,
        public_profiles: a.author_id ? authorsMap.get(a.author_id) : undefined,
        profiles: a.author_id ? authorsMap.get(a.author_id) : undefined,
      }));

      return enriched as Article[];
    },
    staleTime: 1000 * 60 * 3, // Cache for 3 minutes
    gcTime: 1000 * 60 * 5, // Keep in cache for 5 minutes
  });
};

export interface Category {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  color: string | null;
  parent_id: string | null;
  subcategories?: Category[];
}

export const useCategories = () => {
  return useQuery({
    queryKey: ["categories"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("categories")
        .select("*")
        .order("name");

      if (error) throw error;
      
      // Organize into parent/child structure
      const categories = data as Category[];
      const parentCategories = categories.filter(cat => !cat.parent_id);
      const childCategories = categories.filter(cat => cat.parent_id);
      
      // Attach subcategories to parents
      const organized = parentCategories.map(parent => ({
        ...parent,
        subcategories: childCategories.filter(child => child.parent_id === parent.id)
      }));
      
      return organized;
    },
    staleTime: Infinity, // Categories rarely change - cache indefinitely
    gcTime: 1000 * 60 * 60, // Keep in cache for 1 hour
    refetchOnMount: false, // Don't refetch on component mount
    refetchOnWindowFocus: false, // Don't refetch when window regains focus
  });
};

// Hook for infinite scrolling articles
export const useInfiniteArticles = (categorySlug?: string) => {
  return useQuery({
    queryKey: ["infinite-articles", categorySlug],
    queryFn: async () => {
      let query = supabase
        .from("articles")
        .select(`
          id,
          title,
          slug,
          excerpt,
          image_url,
          published_at,
          reading_time,
          views_count,
          likes_count,
          author,
          author_id,
          categories:category_id (
            id,
            name,
            slug,
            color,
            description
          )
        `)
        .eq("published", true)
        .order("published_at", { ascending: false });

      if (categorySlug) {
        // Get the category and its subcategories
        const { data: categoryData } = await supabase
          .from("categories")
          .select("id, subcategories:categories!parent_id(id)")
          .eq("slug", categorySlug)
          .single();
        
        if (categoryData) {
          // Include both parent category and all subcategories
          const categoryIds = [categoryData.id];
          const subcategories = categoryData.subcategories as any;
          if (Array.isArray(subcategories) && subcategories.length > 0) {
            categoryIds.push(...subcategories.map((sub: any) => sub.id));
          }
          query = query.in("category_id", categoryIds);
        }
      }

      const { data, error } = await query;

      if (error) throw error;
      
      const authorIds = Array.from(new Set((data || []).map((a: any) => a.author_id).filter(Boolean)));
      let authorsMap = new Map<string, { username: string; full_name: string | null }>();
      if (authorIds.length > 0) {
        try {
          const { data: authors } = await supabase
            .from("public_profiles")
            .select("id, username, full_name")
            .in("id", authorIds as string[]);
          (authors || []).forEach((p: any) => {
            authorsMap.set(p.id, { username: p.username, full_name: p.full_name });
          });
        } catch (error) {
          console.warn("Could not fetch author profiles:", error);
        }
      }

      const enriched = (data || []).map((a: any) => ({
        ...a,
        public_profiles: a.author_id ? authorsMap.get(a.author_id) : undefined,
        profiles: a.author_id ? authorsMap.get(a.author_id) : undefined,
      }));

      return enriched as Article[];
    },
    staleTime: 1000 * 60 * 2, // Cache for 2 minutes
    gcTime: 1000 * 60 * 5, // Keep in cache for 5 minutes
  });
};