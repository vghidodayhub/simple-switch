import React, { useState, useEffect, useMemo } from 'react';
import { useArticles } from '@/hooks/use-articles';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Link } from 'react-router-dom';
import { Clock, Zap } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';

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

export function BreakingNews() {
  const { data: latestData, isLoading } = useArticles(undefined, 1, 30);
  const [currentIndex, setCurrentIndex] = useState(0);

  const articles = useMemo(
    () =>
      (latestData?.articles ?? [])
        .filter((a) => !EXCLUDED_SLUGS.has(a.categories?.slug?.toLowerCase() ?? ''))
        .slice(0, 5),
    [latestData?.articles]
  );

  useEffect(() => {
    if (articles.length > 1) {
      const interval = setInterval(() => {
        setCurrentIndex((prev) => (prev + 1) % articles.length);
      }, 4000);
      return () => clearInterval(interval);
    }
  }, [articles.length]);

  // Show skeleton during loading
  if (isLoading) {
    return (
      <div className="bg-gradient-to-r from-blue-500/10 via-teal-500/10 to-green-500/10 border-y border-blue-500/20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-4 py-2 min-h-[40px]">
            <Skeleton className="h-6 w-32 shrink-0" />
            <Skeleton className="h-4 flex-1" />
          </div>
        </div>
      </div>
    );
  }

  // Show placeholder when no articles
  if (articles.length === 0) {
    return (
      <div className="bg-gradient-to-r from-blue-500/10 via-teal-500/10 to-green-500/10 border-y border-blue-500/20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-4 py-2 min-h-[40px]">
            <Badge className="shrink-0 bg-gradient-to-r from-blue-600 to-teal-600 hover:from-blue-700 hover:to-teal-700 text-white border-0 flex items-center gap-1.5">
              <Zap className="h-3 w-3" />
              LATEST
            </Badge>
            <span className="text-sm text-muted-foreground">Loading latest explainers...</span>
          </div>
        </div>
      </div>
    );
  }

  const safeIndex = currentIndex % articles.length;
  const currentArticle = articles[safeIndex];

  return (
    <div className="bg-gradient-to-r from-blue-500/10 via-teal-500/10 to-green-500/10 border-y border-blue-500/20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-4 py-2 overflow-hidden min-h-[40px]">
          <Badge className="shrink-0 bg-gradient-to-r from-blue-600 to-teal-600 hover:from-blue-700 hover:to-teal-700 text-white border-0 flex items-center gap-1.5">
            <Zap className="h-3 w-3" />
            LATEST
          </Badge>
          <div className="flex-1 min-w-0">
            <Link
              to={`/article/${currentArticle.slug}`}
              className="block group"
            >
              <div className="flex items-center gap-2 text-sm">
                <p className="truncate group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">
                  {currentArticle.title}
                </p>
                {currentArticle.published_at && (
                  <div className="flex items-center gap-1 text-xs text-muted-foreground shrink-0">
                    <Clock className="h-3 w-3" />
                    {formatDistanceToNow(new Date(currentArticle.published_at), { addSuffix: true })}
                  </div>
                )}
              </div>
            </Link>
          </div>
          {articles.length > 1 && (
            <div className="flex gap-1 shrink-0">
              {articles.map((_, index) => (
                <div
                  key={index}
                  className={`w-2 h-2 rounded-full transition-colors ${
                    index === safeIndex ? 'bg-gradient-to-r from-blue-600 to-teal-600' : 'bg-blue-500/30'
                  }`}
                />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
