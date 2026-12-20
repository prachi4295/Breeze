import * as React from 'react';
import { Component, lazy, Suspense, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { formatMoneyINR } from '@crochet-studio/shared';
import {
  ArrowRight,
  BookOpen,
  Box,
  Compass,
  ShoppingBag,
  Sparkles,
  Store,
  Wand2,
} from 'lucide-react';
import { Badge, Button, Card, CardContent, CardDescription, CardHeader, CardTitle, EmptyState } from '@/components/common';
import { appConfig } from '@/config/env';
import {
  DEMO_CREATORS,
  DEMO_LISTINGS,
  DEMO_TESTIMONIALS,
  DEMO_VENDORS,
} from '@/dev-fixtures/demoData';
import { YarnBallPoster } from '@/features/design-studio/YarnBallPoster';
import { useAuthStore } from '@/stores/authStore';

const HeroSimulatorScene = lazy(() =>
  import('@/features/crochet-simulator/CrochetSimulatorScene').then((m) => ({
    default: m.CrochetSimulatorScene,
  })),
);

const HOW_IT_WORKS = [
  { step: 1, title: 'Imagine', text: 'Capture a palette, silhouette, or gift idea in plain words.' },
  { step: 2, title: 'Design', text: 'Shape dimensions, yarn weight, and construction style.' },
  { step: 3, title: 'Generate Pattern', text: 'Draft row-by-row instructions checked for stitch accuracy.' },
  { step: 4, title: 'Practise in 3D', text: 'Inspect stitches step by step or use the non-3D stitch map.' },
  { step: 5, title: 'Create', text: 'Track rows, yarn notes, and yardage buffers as you crochet.' },
  { step: 6, title: 'Discover and Shop', text: 'Find handmade pieces, yarn kits, and independent creators.' },
] as const;

const STUDIO_PREVIEWS = [
  {
    icon: Wand2,
    title: 'AI Design Studio',
    text: 'Turn ideas into structured design briefs, palettes, and validated pattern drafts.',
    to: '/ai-design-studio',
    bg: 'bg-muted-pink/35',
  },
  {
    icon: Box,
    title: '3D Crochet Studio',
    text: 'Procedural stitch playback with yarn swatches, hook prop, and accessible non-3D fallback.',
    to: '/3d-crochet-studio',
    bg: 'bg-lavender/45',
  },
  {
    icon: BookOpen,
    title: 'Learning Centre',
    text: 'Master foundation, core height, and shaping stitches with interactive practice checklists.',
    to: '/learning-centre',
    bg: 'bg-sage/45',
  },
  {
    icon: ShoppingBag,
    title: 'Crochet Marketplace',
    text: 'Multi-vendor handmade goods, gift wrap options, and direct buyer–seller order messaging.',
    to: '/marketplace',
    bg: 'bg-cream',
  },
] as const;

class HeroErrorBoundary extends Component<
  { fallback: React.ReactNode; children: React.ReactNode },
  { hasError: boolean }
> {
  override state = { hasError: false };
  static getDerivedStateFromError(): { hasError: boolean } {
    return { hasError: true };
  }
  override render(): React.ReactNode {
    return this.state.hasError ? this.props.fallback : this.props.children;
  }
}

function detectWebGL(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const canvas = document.createElement('canvas');
    return Boolean(
      window.WebGLRenderingContext && (canvas.getContext('webgl2') || canvas.getContext('webgl')),
    );
  } catch {
    return false;
  }
}

function useReducedMotion(): boolean {
  const [reduced, setReduced] = useState(() =>
    typeof window !== 'undefined' && window.matchMedia
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false,
  );
  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const handler = (e: MediaQueryListEvent) => setReduced(e.matches);
    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  }, []);
  return reduced;
}

export function LandingPage(): React.JSX.Element {
  const user = useAuthStore((s) => s.user);
  const reducedMotion = useReducedMotion();
  const hasWebGL = useMemo(() => detectWebGL(), []);
  const showSampleFixtures = appConfig.demoMode;
  const poster = (
    <YarnBallPoster className="h-[280px] w-full rounded-3xl border border-charcoal/12 sm:h-[340px]" />
  );

  return (
    <div className="min-h-screen bg-ivory text-charcoal flex flex-col">
      <header className="sticky top-0 z-30 border-b border-charcoal/12 bg-ivory/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Link to="/" className="font-display text-lg font-bold tracking-tight text-charcoal sm:text-xl">
            Crochet Studio AI
          </Link>
          <nav aria-label="Landing navigation" className="flex items-center gap-2">
            <Button asChild variant="ghost" size="sm" className="hidden sm:inline-flex">
              <Link to="/marketplace">Marketplace</Link>
            </Button>
            {user ? (
              <Button asChild size="sm">
                <Link to="/dashboard">Open Dashboard</Link>
              </Button>
            ) : (
              <>
                <Button asChild variant="outline" size="sm">
                  <Link to="/login">Log In</Link>
                </Button>
                <Button asChild size="sm">
                  <Link to="/signup">Start Creating</Link>
                </Button>
              </>
            )}
          </nav>
        </div>
      </header>

      <main className="flex-1">
        {/* Hero */}
        <section className="crochet-texture border-b border-charcoal/10">
          <div className="mx-auto grid max-w-6xl items-center gap-8 px-4 py-12 sm:px-6 md:grid-cols-2 lg:py-16">
            <div className="space-y-5">
              <Badge variant="lavender" className="gap-1">
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                Imagine it. Design it. Learn it. Crochet it.
              </Badge>
              <h1 className="font-display text-4xl font-bold leading-tight tracking-tight text-charcoal sm:text-5xl">
                Crochet Studio AI
              </h1>
              <p className="max-w-xl text-base text-charcoal-muted sm:text-lg">
                Turn ideas into validated crochet patterns, practise stitches in interactive 3D,
                and discover handmade products from independent creators and local vendors.
              </p>
              <div className="flex flex-wrap gap-3 pt-1">
                <Button asChild size="lg">
                  <Link to="/signup">
                    Start Creating
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                </Button>
                <Button asChild size="lg" variant="outline">
                  <Link to="/marketplace">Explore Marketplace</Link>
                </Button>
              </div>
            </div>

            <div className="mx-auto w-full max-w-md">
              {hasWebGL && !reducedMotion ? (
                <div className="h-[280px] overflow-hidden rounded-3xl border border-charcoal/12 bg-cream shadow-sm sm:h-[340px]">
                  <HeroErrorBoundary fallback={poster}>
                    <Suspense fallback={poster}>
                      <HeroSimulatorScene />
                    </Suspense>
                  </HeroErrorBoundary>
                </div>
              ) : (
                poster
              )}
              <p className="mt-2 text-center text-[11px] text-charcoal-muted">
                Live procedural 3D crochet engine (drag to rotate, scroll to zoom)
              </p>
            </div>
          </div>
        </section>

        {/* How It Works */}
        <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6" aria-labelledby="how-heading">
          <div className="text-center">
            <Badge variant="cream">Workflow</Badge>
            <h2 id="how-heading" className="mt-2 font-display text-3xl font-bold text-charcoal">
              How It Works
            </h2>
          </div>
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {HOW_IT_WORKS.map((item) => (
              <Card key={item.step} className="bg-cream/65">
                <CardHeader>
                  <Badge variant="rose" className="w-fit">
                    Step {item.step}
                  </Badge>
                  <CardTitle className="mt-2">{item.title}</CardTitle>
                  <CardDescription>{item.text}</CardDescription>
                </CardHeader>
              </Card>
            ))}
          </div>
        </section>

        <div className="crochet-divider mx-auto max-w-6xl" />

        {/* Ecosystem Previews */}
        <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6" aria-labelledby="preview-heading">
          <h2 id="preview-heading" className="font-display text-3xl font-bold text-charcoal">
            Inside the Studio
          </h2>
          <div className="mt-6 grid gap-4 sm:grid-cols-2">
            {STUDIO_PREVIEWS.map((item) => {
              const Icon = item.icon;
              return (
                <Card key={item.title} className={item.bg}>
                  <CardHeader>
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-ivory text-charcoal border border-charcoal/10">
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </div>
                    <CardTitle className="mt-2">{item.title}</CardTitle>
                    <CardDescription className="text-charcoal">{item.text}</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <Button asChild size="sm" variant="outline">
                      <Link to={item.to}>Explore {item.title}</Link>
                    </Button>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </section>

        {/* Featured Handmade Products */}
        <section className="bg-cream/55 py-14 border-y border-charcoal/10">
          <div className="mx-auto max-w-6xl px-4 sm:px-6 space-y-12">
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-display text-2xl font-bold text-charcoal sm:text-3xl">
                  Featured Handmade Products
                </h2>
                {showSampleFixtures && <Badge variant="rose">Sample</Badge>}
              </div>
              {showSampleFixtures ? (
                <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {DEMO_LISTINGS.map((product) => (
                    <Card key={product.id} className="bg-ivory">
                      <div
                        className="h-24 rounded-t-2xl border-b border-charcoal/10"
                        style={{ backgroundColor: product.accentHex }}
                        aria-hidden="true"
                      />
                      <CardHeader>
                        <div className="flex items-center justify-between gap-2">
                          <Badge variant="cream">Sample</Badge>
                          <span className="text-sm font-bold text-charcoal">
                            {formatMoneyINR(product.price)}
                          </span>
                        </div>
                        <CardTitle className="mt-1 text-base">{product.title}</CardTitle>
                        <CardDescription>by {product.sellerName}</CardDescription>
                      </CardHeader>
                    </Card>
                  ))}
                </div>
              ) : (
                <div className="mt-4">
                  <EmptyState
                    title="Marketplace listings coming online"
                    description="Connect a deployed environment to display live handmade products."
                  />
                </div>
              )}
            </div>

            {/* Local Vendors & Independent Creators */}
            <div className="grid gap-8 lg:grid-cols-2">
              <div>
                <div className="flex items-center gap-2">
                  <Store className="h-5 w-5 text-charcoal" aria-hidden="true" />
                  <h2 className="font-display text-2xl font-bold text-charcoal">Local Vendors</h2>
                  {showSampleFixtures && <Badge variant="rose">Sample</Badge>}
                </div>
                <div className="mt-4 space-y-3">
                  {showSampleFixtures ? (
                    DEMO_VENDORS.map((vendor) => (
                      <div
                        key={vendor.id}
                        className="flex items-center gap-3 rounded-2xl border border-charcoal/12 bg-ivory p-4"
                      >
                        <div
                          className="h-10 w-10 shrink-0 rounded-full border border-charcoal/10"
                          style={{ backgroundColor: vendor.accentHex }}
                          aria-hidden="true"
                        />
                        <div className="min-w-0">
                          <p className="font-semibold text-charcoal">{vendor.name}</p>
                          <p className="text-xs text-charcoal-muted">
                            {vendor.city} · {vendor.specialty}
                          </p>
                        </div>
                      </div>
                    ))
                  ) : (
                    <EmptyState
                      title="No vendors yet"
                      description="Live vendor storefronts will appear once connected."
                    />
                  )}
                </div>
              </div>

              <div>
                <div className="flex items-center gap-2">
                  <Compass className="h-5 w-5 text-charcoal" aria-hidden="true" />
                  <h2 className="font-display text-2xl font-bold text-charcoal">
                    Independent Creators
                  </h2>
                  {showSampleFixtures && <Badge variant="rose">Sample</Badge>}
                </div>
                <div className="mt-4 space-y-3">
                  {showSampleFixtures ? (
                    DEMO_CREATORS.map((creator) => (
                      <div
                        key={creator.id}
                        className="flex items-center gap-3 rounded-2xl border border-charcoal/12 bg-ivory p-4"
                      >
                        <div
                          className="h-10 w-10 shrink-0 rounded-full border border-charcoal/10"
                          style={{ backgroundColor: creator.accentHex }}
                          aria-hidden="true"
                        />
                        <div className="min-w-0">
                          <p className="font-semibold text-charcoal">{creator.name}</p>
                          <p className="text-xs text-charcoal-muted">{creator.focus}</p>
                        </div>
                      </div>
                    ))
                  ) : (
                    <EmptyState
                      title="No creators featured yet"
                      description="Featured independent pattern designers will appear here."
                    />
                  )}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Testimonials */}
        <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6" aria-labelledby="test-heading">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 id="test-heading" className="font-display text-2xl font-bold text-charcoal sm:text-3xl">
              Maker Voices
            </h2>
            <Badge variant="lavender">Sample content</Badge>
          </div>
          {showSampleFixtures ? (
            <div className="mt-6 grid gap-4 md:grid-cols-3">
              {DEMO_TESTIMONIALS.map((item) => (
                <Card key={item.id} className="bg-cream/60">
                  <CardContent className="space-y-3 pt-6">
                    <Badge variant="cream">Sample</Badge>
                    <p className="text-sm leading-relaxed text-charcoal">“{item.quote}”</p>
                    <p className="text-xs font-medium text-charcoal-muted">
                      {item.author} · {item.role}
                    </p>
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : (
            <div className="mt-4">
              <EmptyState
                title="No reviews yet"
                description="Verified community stories will appear here after launch."
              />
            </div>
          )}
        </section>

        {/* Final CTA */}
        <section className="crochet-texture border-t border-charcoal/12 py-14">
          <div className="mx-auto max-w-3xl px-4 text-center sm:px-6">
            <h2 className="font-display text-3xl font-bold text-charcoal">
              Ready to crochet your next idea?
            </h2>
            <p className="mt-2 text-sm text-charcoal-muted sm:text-base">
              Start free in the studio, validate every row deterministically, and explore handmade
              inspiration.
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <Button asChild size="lg">
                <Link to="/signup">
                  Start Creating
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </Button>
              <Button asChild size="lg" variant="outline">
                <Link to="/marketplace">Explore Marketplace</Link>
              </Button>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-charcoal/12 bg-cream/60 py-6">
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-2 px-4 text-xs text-charcoal-muted sm:flex-row sm:items-center sm:px-6">
          <span>Crochet Studio AI — Imagine it. Design it. Learn it. Crochet it.</span>
          <span>Self-hosted Playfair Display &amp; Inter · INR (integer paise)</span>
        </div>
      </footer>
    </div>
  );
}
