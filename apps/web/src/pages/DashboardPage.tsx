import * as React from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { createMoney, formatMoneyINR } from '@crochet-studio/shared';
import { BookOpen, Box, ShoppingBag, Sparkles, User } from 'lucide-react';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  EmptyState,
  ErrorState,
  ProgressBar,
  Skeleton,
} from '@/components/common';
import { services } from '@/services';
import { useAuthStore } from '@/stores/authStore';

export function DashboardPage(): React.JSX.Element {
  const user = useAuthStore((s) => s.user);
  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['dashboard-summary'],
    queryFn: () => services.dashboard.getSummary(),
  });

  return (
    <div className="space-y-6">
      {/* Warm personal workspace header */}
      <section className="rounded-3xl border border-charcoal/12 crochet-texture p-6 sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="sage">Personal Workspace</Badge>
              {data?.isSampleData && <Badge variant="rose">Sample demo data</Badge>}
            </div>
            <h1 className="font-display text-3xl font-bold text-charcoal">
              {user ? `Welcome back, ${user.displayName}` : 'Welcome to your workspace'}
            </h1>
            <p className="max-w-xl text-sm text-charcoal-muted">
              Imagine it. Design it. Learn it. Crochet it. Pick up a project, validate a pattern,
              or discover fresh yarn inspiration.
            </p>
          </div>

          {user && (
            <div className="rounded-2xl border border-charcoal/12 bg-ivory/90 p-4 text-xs text-charcoal min-w-[210px]">
              <div className="flex items-center gap-2 font-semibold">
                <User className="h-4 w-4" aria-hidden="true" />
                Profile Summary
              </div>
              <p className="mt-1.5 text-charcoal-muted capitalize">
                Role: <strong className="text-charcoal">{user.role === 'buyer' ? 'Customer' : user.role}</strong>
              </p>
              <p className="text-charcoal-muted capitalize">
                Skill: <strong className="text-charcoal">{user.skillLevel}</strong>
              </p>
              <p className="text-charcoal-muted capitalize">
                Yarn: <strong className="text-charcoal">{user.preferredYarnWeight}</strong>
              </p>
              <Link to="/profile" className="mt-2 inline-block font-semibold underline">
                Edit preferences
              </Link>
            </div>
          )}
        </div>

        {/* Quick actions */}
        <div className="mt-6 flex flex-wrap gap-2.5">
          <Button asChild variant="accent">
            <Link to="/ai-design-studio">
              <Sparkles className="h-4 w-4" aria-hidden="true" />
              Create with AI
            </Link>
          </Button>
          <Button asChild variant="secondary">
            <Link to="/3d-crochet-studio">
              <Box className="h-4 w-4" aria-hidden="true" />
              Open 3D Studio
            </Link>
          </Button>
          <Button asChild variant="outline">
            <Link to="/learning-centre">
              <BookOpen className="h-4 w-4" aria-hidden="true" />
              Continue Learning
            </Link>
          </Button>
          <Button asChild variant="outline">
            <Link to="/marketplace">
              <ShoppingBag className="h-4 w-4" aria-hidden="true" />
              Find Supplies
            </Link>
          </Button>
        </div>
      </section>

      {isLoading ? (
        <div className="grid gap-4 md:grid-cols-2">
          <Skeleton className="h-40" />
          <Skeleton className="h-40" />
          <Skeleton className="h-40" />
          <Skeleton className="h-40" />
        </div>
      ) : isError ? (
        <ErrorState
          message={error instanceof Error ? error.message : 'Unable to load workspace data.'}
          onRetry={() => void refetch()}
        />
      ) : !data ? (
        <EmptyState
          title="Workspace ready"
          description="Create a pattern or start a project to see your crochet activity here."
        />
      ) : (
        <div className="space-y-6">
          {/* Recent Projects + Learning Progress */}
          <div className="grid gap-6 lg:grid-cols-3">
            <Card className="lg:col-span-2">
              <CardHeader>
                <div className="flex items-center justify-between gap-2">
                  <CardTitle>Recent Projects</CardTitle>
                  <Link to="/my-projects" className="text-xs font-medium underline">
                    View all
                  </Link>
                </div>
                <CardDescription>
                  {data.activeProjectsCount} active project(s) in your workspace
                </CardDescription>
              </CardHeader>
              <CardContent>
                {data.recentProjects.length === 0 ? (
                  <EmptyState
                    title="No projects yet"
                    description="Start a project from Pattern Library to track rows and yarn notes here."
                    action={
                      <Button asChild size="sm">
                        <Link to="/pattern-library">Browse Pattern Library</Link>
                      </Button>
                    }
                  />
                ) : (
                  <div className="grid gap-4 sm:grid-cols-2">
                    {data.recentProjects.map((project) => (
                      <div
                        key={project.id}
                        className="overflow-hidden rounded-2xl border border-charcoal/12 bg-ivory"
                      >
                        <div
                          className="flex h-16 items-center justify-center border-b border-charcoal/10"
                          style={{ backgroundColor: project.accentHex }}
                          aria-hidden="true"
                        >
                          <span className="rounded-full bg-ivory/85 px-2.5 py-0.5 text-[11px] font-medium text-charcoal">
                            Yarn thumbnail
                          </span>
                        </div>
                        <div className="space-y-2.5 p-4">
                          <p className="text-sm font-semibold text-charcoal">{project.title}</p>
                          <p className="text-xs text-charcoal-muted">
                            {project.yarnLabel || 'No yarn label set'}
                          </p>
                          <ProgressBar value={project.progressPct} label="Progress" />
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

            <Card className="bg-lavender/35">
              <CardHeader>
                <CardTitle>Learning Progress</CardTitle>
                <CardDescription>Build confidence across core US crochet stitches</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <ProgressBar
                  value={data.learningProgressPct}
                  label={data.isSampleData ? 'Sample stitch track' : 'Stitch track'}
                />
                <p className="text-xs text-charcoal-muted">
                  Explore foundation chains, magic rings, increases, and decreases in the Learning
                  Centre.
                </p>
                <Button asChild size="sm" variant="outline" className="w-full">
                  <Link to="/learning-centre">Open Learning Centre</Link>
                </Button>
              </CardContent>
            </Card>
          </div>

          {/* Recent Patterns + Current Orders */}
          <div className="grid gap-6 md:grid-cols-2">
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between gap-2">
                  <CardTitle>Recent Patterns &amp; Designs</CardTitle>
                  <Link to="/pattern-studio" className="text-xs font-medium underline">
                    New pattern
                  </Link>
                </div>
                <CardDescription>{data.savedPatternsCount} saved pattern(s)</CardDescription>
              </CardHeader>
              <CardContent>
                {data.recentPatternTitles.length === 0 ? (
                  <EmptyState
                    title="No patterns saved yet"
                    description="Create and validate your first crochet pattern in Pattern Studio."
                    action={
                      <Button asChild size="sm">
                        <Link to="/pattern-studio">Open Pattern Studio</Link>
                      </Button>
                    }
                  />
                ) : (
                  <ul className="space-y-2 text-sm text-charcoal">
                    {data.recentPatternTitles.map((title) => (
                      <li
                        key={title}
                        className="rounded-xl border border-charcoal/10 bg-ivory px-3 py-2.5"
                      >
                        {title}
                      </li>
                    ))}
                  </ul>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <div className="flex items-center justify-between gap-2">
                  <CardTitle>Current Orders</CardTitle>
                  <Link to="/my-orders" className="text-xs font-medium underline">
                    View all
                  </Link>
                </div>
                <CardDescription>{data.openOrdersCount} open order(s)</CardDescription>
              </CardHeader>
              <CardContent>
                {data.currentOrders.length === 0 ? (
                  <EmptyState
                    title="No orders yet"
                    description="Discover handmade crochet goods and yarn kits in the Marketplace."
                    action={
                      <Button asChild size="sm" variant="outline">
                        <Link to="/marketplace">Explore Marketplace</Link>
                      </Button>
                    }
                  />
                ) : (
                  <ul className="space-y-2">
                    {data.currentOrders.map((order) => (
                      <li
                        key={order.id}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-charcoal/10 bg-ivory px-3 py-2.5 text-xs"
                      >
                        <div>
                          <p className="font-semibold text-charcoal">{order.title}</p>
                          <p className="capitalize text-charcoal-muted">{order.status}</p>
                        </div>
                        <span className="font-semibold text-charcoal">
                          {formatMoneyINR(createMoney(order.totalPaise))}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Recommended Products */}
          <Card className="bg-cream/60">
            <CardHeader>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <CardTitle>Recommended Supplies &amp; Handmade Finds</CardTitle>
                {data.isSampleData && <Badge variant="rose">Sample</Badge>}
              </div>
              <CardDescription>Curated suggestions to pair with your next project</CardDescription>
            </CardHeader>
            <CardContent>
              {data.recommendedProducts.length === 0 ? (
                <EmptyState
                  title="No recommendations yet"
                  description="Once connected to the marketplace, yarn kits and tools will appear here."
                />
              ) : (
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {data.recommendedProducts.map((item) => (
                    <div
                      key={item.id}
                      className="overflow-hidden rounded-2xl border border-charcoal/12 bg-ivory"
                    >
                      <div
                        className="h-16 border-b border-charcoal/10"
                        style={{ backgroundColor: item.accentHex }}
                        aria-hidden="true"
                      />
                      <div className="space-y-1 p-4">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs text-charcoal-muted">{item.sellerName}</span>
                          {item.isSample && <Badge variant="cream">Sample</Badge>}
                        </div>
                        <p className="text-sm font-semibold text-charcoal">{item.title}</p>
                        <p className="text-sm font-bold text-charcoal">
                          {formatMoneyINR(createMoney(item.pricePaise))}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
