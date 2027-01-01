import { useState, useEffect, useCallback, useRef } from "react";
import { Link } from "react-router-dom";
import useEmblaCarousel from "embla-carousel-react";
import { Button } from "@/components/ui/button";
import { 
  Newspaper, 
  BookOpen, 
  Briefcase, 
  ArrowRight, 
  ChevronLeft, 
  ChevronRight 
} from "lucide-react";
import { cn } from "@/lib/utils";

const slides = [
  {
    id: 1,
    badge: "Tech & Engineering Explainers",
    headline: "The Bulletin Briefs",
    highlight: "How Modern Systems Actually Work",
    description: "Deep, diagram-led explainers on AI, cloud infrastructure, fintech, defence, and the engineering behind everyday technology.",
    cta: { text: "Browse Explainers", link: "#featured", icon: Newspaper },
    gradient: "from-primary via-primary/90 to-primary/70",
  },
  {
    id: 2,
    badge: "AI, Cloud & Architecture",
    headline: "Systems Design",
    highlight: "Explained With Diagrams",
    description: "Clear visual guides on distributed systems, LLMs, APIs, databases, and cloud infrastructure.",
    cta: { text: "Explore Tech Guides", link: "/category/technology", icon: BookOpen },
    gradient: "from-emerald-600 via-emerald-500 to-teal-500",
  },
  {
    id: 3,
    badge: "Fintech, Defence & Sports Tech",
    headline: "Behind the Scenes",
    highlight: "Of Real-World Engineering",
    description: "How UPI, radar, satellite navigation, and automated sports tracking work under the hood.",
    cta: { text: "Explore Topics", link: "#tech-hub", icon: Briefcase },
    gradient: "from-blue-600 via-blue-500 to-indigo-500",
  },
];

export function HeroCarousel() {
  const sectionRef = useRef<HTMLElement>(null);
  const [emblaRef, emblaApi] = useEmblaCarousel({ 
    loop: true,
    align: "start",
    skipSnaps: false,
    duration: 25
  });
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [isInView, setIsInView] = useState(true);
  const wasInViewRef = useRef(true);

  const scrollPrev = useCallback(() => emblaApi?.scrollPrev(), [emblaApi]);
  const scrollNext = useCallback(() => emblaApi?.scrollNext(), [emblaApi]);
  const scrollTo = useCallback((index: number) => emblaApi?.scrollTo(index), [emblaApi]);

  // IntersectionObserver to detect when carousel is in view
  useEffect(() => {
    if (!sectionRef.current) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        setIsInView(entry.isIntersecting);
      },
      { threshold: 0.1 }
    );

    observer.observe(sectionRef.current);
    return () => observer.disconnect();
  }, []);

  // ReInit when returning into view (key fix for scroll-away blank issue)
  useEffect(() => {
    if (!emblaApi) return;

    // Detect transition from not-in-view to in-view
    if (isInView && !wasInViewRef.current) {
      emblaApi.reInit();
      // Ensure we're on a valid snap
      const currentSnap = emblaApi.selectedScrollSnap();
      emblaApi.scrollTo(currentSnap, true);
    }
    wasInViewRef.current = isInView;
  }, [isInView, emblaApi]);

  // ReInit on mount, visibility change, and resize
  useEffect(() => {
    if (!emblaApi) return;

    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        emblaApi.reInit();
      }
    };

    const handleFocus = () => {
      emblaApi.reInit();
    };

    let resizeTimeout: NodeJS.Timeout;
    const handleResize = () => {
      clearTimeout(resizeTimeout);
      resizeTimeout = setTimeout(() => {
        emblaApi.reInit();
      }, 150);
    };

    // Initial reInit after a short delay
    const initTimeout = setTimeout(() => {
      emblaApi.reInit();
    }, 100);

    document.addEventListener("visibilitychange", handleVisibilityChange);
    window.addEventListener("focus", handleFocus);
    window.addEventListener("resize", handleResize);

    return () => {
      clearTimeout(initTimeout);
      clearTimeout(resizeTimeout);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      window.removeEventListener("focus", handleFocus);
      window.removeEventListener("resize", handleResize);
    };
  }, [emblaApi]);

  // Auto-play functionality - only when in view
  useEffect(() => {
    if (!emblaApi || !isInView) return;

    const autoplay = setInterval(() => {
      emblaApi.scrollNext();
    }, 5000);

    return () => clearInterval(autoplay);
  }, [emblaApi, isInView]);

  // Track selected slide
  useEffect(() => {
    if (!emblaApi) return;

    const onSelect = () => {
      setSelectedIndex(emblaApi.selectedScrollSnap());
    };

    emblaApi.on("select", onSelect);
    emblaApi.on("init", onSelect);
    onSelect();

    return () => {
      emblaApi.off("select", onSelect);
      emblaApi.off("init", onSelect);
    };
  }, [emblaApi]);

  return (
    <section 
      ref={sectionRef}
      className="relative overflow-hidden rounded-2xl mb-8 h-[400px] md:h-[450px]"
    >
      {/* Carousel Container - GPU stability classes */}
      <div 
        ref={emblaRef} 
        className="overflow-hidden h-full transform-gpu will-change-transform"
        style={{ backfaceVisibility: "hidden", WebkitBackfaceVisibility: "hidden" }}
      >
        <div className="flex h-full">
          {slides.map((slide, index) => {
            const isActive = selectedIndex === index;
            
            return (
              <div
                key={slide.id}
                className="flex-[0_0_100%] min-w-0 h-full transform-gpu will-change-transform"
                style={{ backfaceVisibility: "hidden", WebkitBackfaceVisibility: "hidden" }}
              >
                <div
                  className={cn(
                    "relative overflow-hidden rounded-2xl py-12 px-6 md:py-16 md:px-12 bg-gradient-to-br h-full isolate transform-gpu",
                    slide.gradient
                  )}
                  style={{ backfaceVisibility: "hidden", WebkitBackfaceVisibility: "hidden" }}
                >
                  {/* Background decorative elements - reduced blur for GPU stability */}
                  <div className="absolute inset-0 overflow-hidden pointer-events-none">
                    <div className="absolute -top-24 -right-24 w-96 h-96 bg-white/5 rounded-full blur-2xl" />
                    <div className="absolute -bottom-24 -left-24 w-96 h-96 bg-white/5 rounded-full blur-2xl" />
                    <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-white/[0.02] rounded-full" />
                    <div className="absolute top-20 right-20 w-4 h-4 bg-white/20 rounded-full" />
                    <div className="absolute bottom-32 left-32 w-3 h-3 bg-white/15 rounded-full" />
                  </div>

                  <div className="relative z-10 text-center max-w-4xl mx-auto">
                    {/* Badge - removed backdrop-blur to avoid GPU issues */}
                    <div
                      className={cn(
                        "inline-flex items-center gap-2 bg-white/15 border border-white/20 rounded-full px-4 py-2 mb-6",
                        isActive && "animate-fade-in"
                      )}
                    >
                      <span className="text-sm font-medium text-white">{slide.badge}</span>
                    </div>

                    {/* Heading */}
                    {(() => {
                      const Heading = index === 0 ? "h1" : "h2";
                      return (
                        <Heading
                          className={cn(
                            "text-3xl md:text-4xl lg:text-5xl font-bold text-white mb-4 leading-tight",
                            isActive && "animate-fade-in"
                          )}
                          style={{ animationDelay: isActive ? "0.1s" : "0s" }}
                        >
                          {slide.headline}
                          <span className="block mt-2 bg-gradient-to-r from-white to-white/80 bg-clip-text text-transparent">
                            {slide.highlight}
                          </span>
                        </Heading>
                      );
                    })()}

                    {/* Description */}
                    <p
                      className={cn(
                        "text-lg md:text-xl text-white/90 mb-8 max-w-2xl mx-auto leading-relaxed",
                        isActive && "animate-fade-in"
                      )}
                      style={{ animationDelay: isActive ? "0.2s" : "0s" }}
                    >
                      {slide.description}
                    </p>

                    {/* CTA Button */}
                    <div
                      className={cn(
                        isActive && "animate-fade-in"
                      )}
                      style={{ animationDelay: isActive ? "0.3s" : "0s" }}
                    >
                      <Button
                        asChild
                        size="lg"
                        className="bg-white text-primary hover:bg-white/90 shadow-lg hover:shadow-xl transition-all group"
                      >
                        <Link to={slide.cta.link}>
                          <slide.cta.icon className="mr-2 h-5 w-5" />
                          {slide.cta.text}
                          <ArrowRight className="ml-2 h-4 w-4 group-hover:translate-x-1 transition-transform" />
                        </Link>
                      </Button>
                    </div>

                    {/* Stats Row */}
                    <div
                      className={cn(
                        "grid grid-cols-3 gap-6 pt-10 mt-8 border-t border-white/10",
                        isActive && "animate-fade-in"
                      )}
                      style={{ animationDelay: isActive ? "0.4s" : "0s" }}
                    >
                      <div className="text-center">
                        <div className="text-2xl md:text-3xl font-bold text-white">50K+</div>
                        <div className="text-sm text-white/70">Daily Readers</div>
                      </div>
                      <div className="text-center">
                        <div className="text-2xl md:text-3xl font-bold text-white">1000+</div>
                        <div className="text-sm text-white/70">Articles</div>
                      </div>
                      <div className="text-center">
                        <div className="text-2xl md:text-3xl font-bold text-white">24/7</div>
                        <div className="text-sm text-white/70">Explainer Updates</div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Navigation Arrows - removed backdrop-blur */}
      <button
        onClick={scrollPrev}
        className="absolute left-4 top-1/2 -translate-y-1/2 z-20 bg-black/30 hover:bg-black/40 rounded-full p-2 transition-all hover:scale-110 hidden md:flex items-center justify-center opacity-70 hover:opacity-100"
        aria-label="Previous slide"
      >
        <ChevronLeft className="h-6 w-6 text-white" />
      </button>
      <button
        onClick={scrollNext}
        className="absolute right-4 top-1/2 -translate-y-1/2 z-20 bg-black/30 hover:bg-black/40 rounded-full p-2 transition-all hover:scale-110 hidden md:flex items-center justify-center opacity-70 hover:opacity-100"
        aria-label="Next slide"
      >
        <ChevronRight className="h-6 w-6 text-white" />
      </button>

      {/* Dot Indicators */}
      <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-20 flex items-center gap-2">
        {slides.map((_, index) => (
          <button
            key={index}
            onClick={() => scrollTo(index)}
            className={cn(
              "transition-all duration-300 rounded-full",
              selectedIndex === index
                ? "w-8 h-2 bg-white"
                : "w-2 h-2 bg-white/50 hover:bg-white/70"
            )}
            aria-label={`Go to slide ${index + 1}`}
          />
        ))}
      </div>

      {/* Progress Bar */}
      <div className="absolute bottom-0 left-0 right-0 h-1 bg-white/20">
        <div
          className="h-full bg-white/60 transition-all duration-300"
          style={{ width: `${((selectedIndex + 1) / slides.length) * 100}%` }}
        />
      </div>
    </section>
  );
}
