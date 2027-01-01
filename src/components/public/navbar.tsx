import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { ThemeToggle } from "@/components/theme-toggle";
import { useCategories } from "@/hooks/use-articles";
import { Menu, X, Target } from "lucide-react";
import React, { useState, useRef, useCallback } from "react";
import { cn } from "@/lib/utils";
import { UserMenu } from "@/components/public/user-menu";
import { SITE_TAGLINE } from "@/lib/site-identity";

export function Navbar() {
  const { data: categories } = useCategories();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeDropdown, setActiveDropdown] = useState<string | null>(null);
  const closeTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  // Handlers for dropdown hover with delay
  const handleMouseEnter = useCallback((key: string) => {
    if (closeTimeoutRef.current) {
      clearTimeout(closeTimeoutRef.current);
      closeTimeoutRef.current = null;
    }
    setActiveDropdown(key);
  }, []);

  const handleMouseLeave = useCallback(() => {
    closeTimeoutRef.current = setTimeout(() => {
      setActiveDropdown(null);
    }, 150);
  }, []);

  // Preload categories data on mount to eliminate hover delays
  React.useEffect(() => {
    if (categories) {
      // Data is loaded, preload is complete
      console.log('Categories preloaded:', categories.length);
    }
  }, [categories]);

  // Jobs subcategories will be fetched dynamically from the database
  const jobsCategory = categories?.find(cat => cat.slug === 'jobs');
  const jobsSubcategories = jobsCategory?.subcategories || [];

  // All news categories (Business, Defence, Education, General, Politics,
  // Sports, Technology, World) show in the desktop row. Only the special
  // sections — Web3 for India, AI Exam Hub, Exam Prep — live under "More",
  // so the bar stays on one line and never changes height. No ad is ever
  // pushed or covered.
  const allNavCategories = (categories ?? []).filter(
    (category: any) =>
      category.slug !== 'jobs' &&
      category.slug !== 'upscbriefs' &&
      category.slug !== 'web3forindia' &&
      !category.name.startsWith('Jobs/') &&
      !category.name.toLowerCase().includes('upsc')
  );
  const mainCategories = allNavCategories;



  return (
    <header className="sticky top-0 z-50 w-full border-b border-border bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="container flex h-16 min-h-16 items-center gap-2">
        <div className="mr-2 hidden min-w-0 flex-1 md:flex md:items-center">
          <Link to="/" className="mr-5 flex shrink-0 items-center space-x-2">
            <img 
              src="/logo.png" 
              alt="TheBulletinBriefs Logo" 
              className="w-8 h-8 rounded-full object-cover"
            />
            <div className="flex flex-col">
              <span className="font-bold text-lg xl:text-xl bg-gradient-primary bg-clip-text text-transparent leading-tight whitespace-nowrap">
                TheBulletinBriefs
              </span>
              <span className="block text-[10px] text-muted-foreground font-medium tracking-wide whitespace-nowrap">
                {SITE_TAGLINE}
              </span>
            </div>
          </Link>
          <nav className="flex flex-1 min-w-0 flex-nowrap items-center gap-x-2 xl:gap-x-4 text-[13px] xl:text-sm font-medium whitespace-nowrap" data-no-translate>
            <Link
              to="/"
              className="transition-colors hover:text-foreground/80 text-foreground/60"
            >
              Home
            </Link>
            {mainCategories.map((category) => {
              const hasSubcategories = category.subcategories && category.subcategories.length > 0;

              if (hasSubcategories) {
                return (
                  <div
                    key={category.id}
                    className="relative"
                    onMouseEnter={() => handleMouseEnter(category.id)}
                    onMouseLeave={handleMouseLeave}
                  >
                    <Link
                      to={`/category/${category.slug}`}
                      className="transition-all duration-200 hover:text-foreground hover:scale-105 text-foreground/60 cursor-pointer relative inline-block"
                    >
                      {category.name}
                      <span className={cn(
                        "absolute -bottom-1 left-0 h-0.5 bg-primary transition-all duration-200",
                        activeDropdown === category.id ? "w-full" : "w-0"
                      )}></span>
                    </Link>
                    {/* Dropdown */}
                    <div
                      className={cn(
                        "absolute top-full left-0 mt-2 w-56 before:absolute before:-top-2 before:left-0 before:h-2 before:w-full before:content-[''] bg-popover border border-border shadow-xl rounded-md transition-all duration-200 z-[99999]",
                        activeDropdown === category.id ? "opacity-100 visible" : "opacity-0 invisible pointer-events-none"
                      )}
                      data-no-translate
                      onMouseEnter={() => handleMouseEnter(category.id)}
                      onMouseLeave={handleMouseLeave}
                    >
                      {category.slug !== 'web3forindia' && (
                        <Link to={`/category/${category.slug}`} className="block px-4 py-2 text-sm hover:bg-accent hover:text-foreground rounded-t-md transition-colors">
                          All {category.name}
                        </Link>
                      )}
                      {category.subcategories?.map((subcat: any) => (
                        <Link key={subcat.id} to={`/${category.slug}/${subcat.slug}`} className="block px-4 py-2 text-sm hover:bg-accent hover:text-foreground last:rounded-b-md transition-colors">
                          {subcat.name}
                        </Link>
                      ))}
                    </div>
                  </div>
                );
              }

              return (
                <Link
                  key={category.id}
                  to={`/category/${category.slug}`}
                  className="transition-colors hover:text-foreground/80 text-foreground/60"
                >
                  {category.name}
                </Link>
              );
            })}
            {jobsCategory && jobsSubcategories.length > 0 && (
              <div 
                className="relative"
                onMouseEnter={() => handleMouseEnter('jobs')}
                onMouseLeave={handleMouseLeave}
              >
                <Link
                  to="/category/jobs"
                  className="transition-all duration-200 hover:text-foreground hover:scale-105 text-foreground/60 cursor-pointer relative inline-block"
                >
                  Jobs
                  <span className={cn(
                    "absolute -bottom-1 left-0 h-0.5 bg-primary transition-all duration-200",
                    activeDropdown === 'jobs' ? "w-full" : "w-0"
                  )}></span>
                </Link>
                {/* Dropdown */}
                <div 
                  className={cn(
                    "absolute top-full left-0 mt-2 w-56 before:absolute before:-top-2 before:left-0 before:h-2 before:w-full before:content-[''] bg-popover border border-border shadow-xl rounded-md transition-all duration-200 z-[99999]",
                    activeDropdown === 'jobs' ? "opacity-100 visible" : "opacity-0 invisible pointer-events-none"
                  )} 
                  data-no-translate
                  onMouseEnter={() => handleMouseEnter('jobs')}
                  onMouseLeave={handleMouseLeave}
                >
                  <Link to="/category/jobs" className="block px-4 py-2 text-sm hover:bg-accent hover:text-foreground rounded-t-md transition-colors">
                    All Jobs
                  </Link>
                  {jobsSubcategories.map((subcat: any) => (
                    <Link
                      key={subcat.id}
                      to={`/jobs/${subcat.slug}`}
                      className="block px-4 py-2 text-sm hover:bg-accent hover:text-foreground last:rounded-b-md transition-colors"
                    >
                      {subcat.name}
                    </Link>
                  ))}
                </div>
              </div>
            )}
            <div
              className="relative"
              onMouseEnter={() => handleMouseEnter('tools')}
              onMouseLeave={handleMouseLeave}
            >
              <Link
                to="/tools"
                className="transition-all duration-200 hover:text-foreground hover:scale-105 text-foreground/60 cursor-pointer relative inline-block"
              >
                Tools
                <span className={cn(
                  "absolute -bottom-1 left-0 h-0.5 bg-primary transition-all duration-200",
                  activeDropdown === 'tools' ? "w-full" : "w-0"
                )}></span>
              </Link>
              <div
                className={cn(
                  "absolute top-full left-0 mt-2 w-56 before:absolute before:-top-2 before:left-0 before:h-2 before:w-full before:content-[''] bg-popover border border-border shadow-xl rounded-md transition-all duration-200 z-[99999]",
                  activeDropdown === 'tools' ? "opacity-100 visible" : "opacity-0 invisible pointer-events-none"
                )}
                data-no-translate
                onMouseEnter={() => handleMouseEnter('tools')}
                onMouseLeave={handleMouseLeave}
              >
                <Link to="/tools" className="block px-4 py-2 text-sm hover:bg-accent hover:text-foreground rounded-t-md transition-colors">
                  Free Online Tools
                </Link>
                <Link to="/students" className="block px-4 py-2 text-sm hover:bg-accent hover:text-foreground transition-colors">
                  Class 1–12 Resources
                </Link>
                <Link to="/calculators" className="block px-4 py-2 text-sm hover:bg-accent hover:text-foreground transition-colors">
                  Calculators
                </Link>
                <Link to="/calculators/payroll" className="block px-4 py-2 text-sm hover:bg-accent hover:text-foreground rounded-b-md transition-colors">
                  Payroll Calculators
                </Link>
              </div>
            </div>
            <div
              className="relative"
              onMouseEnter={() => handleMouseEnter('more')}
              onMouseLeave={handleMouseLeave}
            >
              <button
                type="button"
                aria-haspopup="true"
                aria-expanded={activeDropdown === 'more'}
                className="transition-colors hover:text-foreground/80 text-foreground/60 cursor-pointer relative inline-block"
              >
                More
                <span className={cn(
                  "absolute -bottom-1 left-0 h-0.5 bg-primary transition-all duration-200",
                  activeDropdown === 'more' ? "w-full" : "w-0"
                )}></span>
              </button>
              <div
                className={cn(
                  "absolute top-full right-0 mt-2 w-56 before:absolute before:-top-2 before:left-0 before:h-2 before:w-full before:content-[''] bg-popover border border-border shadow-xl rounded-md transition-all duration-200 z-[99999]",
                  activeDropdown === 'more' ? "opacity-100 visible" : "opacity-0 invisible pointer-events-none"
                )}
                data-no-translate
                onMouseEnter={() => handleMouseEnter('more')}
                onMouseLeave={handleMouseLeave}
              >
                <Link
                  to="/hackathons"
                  className="block px-4 py-2 text-sm hover:bg-accent hover:text-foreground first:rounded-t-md last:rounded-b-md"
                >
                  Hackathons
                </Link>
                <Link
                  to="/events"
                  className="block px-4 py-2 text-sm hover:bg-accent hover:text-foreground first:rounded-t-md last:rounded-b-md"
                >
                  Global events
                </Link>
                <Link
                  to="/upscbriefs"
                  title="UPSC notes, current affairs, GS papers and optionals"
                  className="block px-4 py-2 text-sm hover:bg-accent hover:text-foreground first:rounded-t-md last:rounded-b-md transition-colors"
                >
                  UPSC Briefs
                </Link>
                <Link
                  to="/web3forindia"
                  className="block px-4 py-2 text-sm hover:bg-accent hover:text-foreground first:rounded-t-md last:rounded-b-md transition-colors"
                >
                  Web3 for India
                </Link>
                <Link
                  to="/ai-exam-hub"
                  title="JEE, NEET & MHT CET formula sheets, PYQs and AI tutor"
                  className="block px-4 py-2 text-sm hover:bg-accent hover:text-foreground first:rounded-t-md last:rounded-b-md transition-colors"
                >
                  AI Exam Hub
                </Link>
                <Link
                  to="/exambriefs"
                  className="block px-4 py-2 text-sm hover:bg-accent hover:text-foreground first:rounded-t-md last:rounded-b-md transition-colors"
                >
                  Exam Prep
                </Link>
              </div>
            </div>
          </nav>


        </div>
        
        {/* Mobile menu button */}
        <Button
          variant="ghost"
          className="mr-2 px-0 text-base hover:bg-transparent focus-visible:bg-transparent focus-visible:ring-0 focus-visible:ring-offset-0 md:hidden"
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
        >
          <img 
            src="/logo.png" 
            alt="TheBulletinBriefs Logo" 
            className="w-8 h-8 rounded-full object-cover mr-2"
          />
          <div className="flex flex-col items-start">
            <span className="font-bold text-lg bg-gradient-primary bg-clip-text text-transparent leading-tight">
              TheBulletinBriefs
            </span>
            <span className="text-[9px] text-muted-foreground font-medium">
              {SITE_TAGLINE}
            </span>
          </div>
          {mobileMenuOpen ? (
            <X className="ml-2 h-4 w-4" />
          ) : (
            <Menu className="ml-2 h-4 w-4" />
          )}
        </Button>

        <div className="flex shrink-0 items-center justify-end ml-auto">
          <nav className="flex items-center space-x-2">
            <ThemeToggle />
            <UserMenu />
          </nav>
        </div>
      </div>

      {/* Mobile navigation */}
      {mobileMenuOpen && (
        <div className="md:hidden border-t border-border" data-no-translate>
          <div className="max-h-[calc(100vh-4rem)] overflow-y-auto bg-background">
            <div className="px-2 pt-2 pb-3 space-y-1 sm:px-3">
              <Link
                to="/"
                className="block px-3 py-3 text-base font-medium text-foreground/60 hover:text-foreground hover:bg-accent rounded-md transition-colors"
                onClick={() => setMobileMenuOpen(false)}
              >
                Home
              </Link>
              <Link
                to="/exambriefs"
                className="flex min-h-[44px] items-center gap-2 px-3 py-3 text-base font-medium text-emerald-700 dark:text-emerald-400 hover:bg-accent rounded-md transition-colors"
                onClick={() => setMobileMenuOpen(false)}
              >
                <Target className="h-4 w-4" aria-hidden="true" /> Exam Prep (ExamBriefs)
              </Link>
              <Link
                to="/hackathons"
                className="flex min-h-[44px] items-center gap-2 px-3 py-3 text-base font-medium text-foreground/80 hover:bg-accent rounded-md transition-colors"
                onClick={() => setMobileMenuOpen(false)}
              >
                Hackathons
              </Link>
              <Link
                to="/events"
                className="flex min-h-[44px] items-center gap-2 px-3 py-3 text-base font-medium text-foreground/80 hover:bg-accent rounded-md transition-colors"
                onClick={() => setMobileMenuOpen(false)}
              >
                Global events
              </Link>
              <Link
                to="/upscbriefs"
                className="flex min-h-[44px] items-center gap-2 px-3 py-3 text-base font-medium text-foreground/80 hover:bg-accent rounded-md transition-colors"
                onClick={() => setMobileMenuOpen(false)}
              >
                UPSC Briefs (Notes & Current Affairs)
              </Link>
              <Link
                to="/ai-exam-hub"
                className="flex min-h-[44px] items-center gap-2 px-3 py-3 text-base font-medium text-indigo-700 dark:text-indigo-400 hover:bg-accent rounded-md transition-colors"
                onClick={() => setMobileMenuOpen(false)}
              >
                <Target className="h-4 w-4" aria-hidden="true" /> AI Exam Hub (JEE, NEET, CET)
              </Link>


              {categories?.filter(category => category.slug !== 'jobs' && category.slug !== 'upscbriefs' && !category.name.startsWith('Jobs/') && !category.name.toLowerCase().includes('upsc')).map((category: any) => (
                <div key={category.id} className="space-y-1">
                  <Link
                    to={`/category/${category.slug}`}
                    className="block px-3 py-3 text-base font-medium text-foreground/60 hover:text-foreground hover:bg-accent rounded-md transition-colors"
                    onClick={() => setMobileMenuOpen(false)}
                  >
                    {category.name}
                  </Link>
                  {category.subcategories && category.subcategories.length > 0 && (
                    <div className="pl-3 space-y-1 border-l-2 border-border ml-3">
                      {category.subcategories.map((subcat: any) => (
                        <Link
                          key={subcat.id}
                          to={`/${category.slug}/${subcat.slug}`}
                          className="block px-3 py-2 text-sm text-foreground/60 hover:text-foreground hover:bg-accent/50 rounded-md transition-colors"
                          onClick={() => setMobileMenuOpen(false)}
                        >
                          {subcat.name}
                        </Link>
                      ))}
                    </div>
                  )}
                </div>
              ))}
              {jobsCategory && jobsSubcategories.length > 0 && (
                <div className="border-t border-border mt-2 pt-2 space-y-1">
                  <Link
                    to="/category/jobs"
                    className="block px-3 py-3 text-base font-medium text-foreground/60 hover:text-foreground hover:bg-accent rounded-md transition-colors"
                    onClick={() => setMobileMenuOpen(false)}
                  >
                    Jobs
                  </Link>
                  <div className="pl-3 space-y-1 border-l-2 border-border ml-3">
                    {jobsSubcategories.map((subcat: any) => (
                      <Link
                        key={subcat.id}
                        to={`/jobs/${subcat.slug}`}
                        className="block px-3 py-2 text-sm text-foreground/60 hover:text-foreground hover:bg-accent/50 rounded-md transition-colors"
                        onClick={() => setMobileMenuOpen(false)}
                      >
                        {subcat.name}
                      </Link>
                    ))}
                  </div>
                </div>
              )}
              <div className="border-t border-border mt-2 pt-2 space-y-1">
                <Link
                  to="/tools"
                  className="block px-3 py-3 text-base font-medium text-foreground/60 hover:text-foreground hover:bg-accent rounded-md transition-colors"
                  onClick={() => setMobileMenuOpen(false)}
                >
                  Tools
                </Link>
                <div className="pl-3 space-y-1 border-l-2 border-border ml-3">
                  <Link
                    to="/calculators"
                    className="block px-3 py-2 text-sm text-foreground/60 hover:text-foreground hover:bg-accent/50 rounded-md transition-colors"
                    onClick={() => setMobileMenuOpen(false)}
                  >
                    Calculators
                  </Link>
                  <Link
                    to="/calculators/payroll"
                    className="block px-3 py-2 text-sm text-foreground/60 hover:text-foreground hover:bg-accent/50 rounded-md transition-colors"
                    onClick={() => setMobileMenuOpen(false)}
                  >
                    Payroll Calculators
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}