import { useArticles } from '@/hooks/use-articles';
import { ArticleCard } from './article-card';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';

const EXCLUDED_SLUGS = new Set([
  // Parents
  'upscbriefs',
  'education',
  'jobs',
  'web3forindia',
  // Jobs child categories
  'admit-cards',
  'exam-updates',
  'government-jobs',
  'previous-year-papers',
  'private-jobs',
  'results',
  // Education child categories
  'college',
  'exams',
  'scholarships',
  'school',
]);

export function FeaturedArticles() {
  const { data: rawData, isLoading, error, refetch } = useArticles(undefined, 1, 30, undefined, true);
  // Only non-exam stories with a real photo appear here; image-less tech guides live in the Tech Hub cards.
  const featuredData = rawData
    ? {
        ...rawData,
        articles: rawData.articles
          .filter((a) => !!a.image_url && !EXCLUDED_SLUGS.has(a.categories?.slug?.toLowerCase() ?? ''))
          .slice(0, 4),
      }
    : rawData;

  if (isLoading) {
    return (
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="lg:row-span-2">
          <Skeleton className="w-full h-96" />
        </div>
        <div className="space-y-4">
          <Skeleton className="w-full h-44" />
          <Skeleton className="w-full h-44" />
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="text-center py-8">
        <p className="text-muted-foreground">Unable to load featured stories</p>
        <Button variant="ghost" size="sm" onClick={() => refetch()}>
          Try Again
        </Button>
      </div>
    );
  }

  if (!featuredData?.articles || featuredData.articles.length === 0) {
    return null;
  }

  const [mainArticle, ...sideArticles] = featuredData.articles;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      {/* Main Featured Article */}
      <div className="lg:row-span-2">
        <ArticleCard
          article={mainArticle}
          featured
        />
      </div>

      {/* Side Articles */}
      {sideArticles.length > 0 && (
        <div className="space-y-6">
          {sideArticles.slice(0, 2).map((article) => (
            <ArticleCard
              key={article.id}
              article={article}
            />
          ))}
        </div>
      )}
    </div>
  );
}
