import * as React from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  createMoney,
  formatMoneyINR,
  STITCH_DEFINITIONS,
  type StitchCode,
} from '@crochet-studio/shared';
import { Box, Lock, Sparkles } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { appConfig } from '@/config/env';
import { NAV_ITEMS } from '@/config/navigation';
import { services } from '@/services';

const PREVIEW_STITCHES: readonly StitchCode[] = ['ch', 'sc', 'hdc', 'dc', 'inc', 'dec'];

export function HomePage(): React.JSX.Element {
  const { data: user } = useQuery({
    queryKey: ['session-user'],
    queryFn: () => services.auth.getCurrentUser(),
  });

  const { data: patterns } = useQuery({
    queryKey: ['patterns'],
    queryFn: () => services.data.listPatterns(),
    enabled: appConfig.demoMode,
  });

  const samplePrice = formatMoneyINR(createMoney(49950));

  return (
    <div className="space-y-6">
      <section className="rounded-3xl border border-charcoal/12 bg-gradient-to-br from-cream via-ivory to-muted-pink/35 p-6 sm:p-8">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="sage">Phase 1 Active</Badge>
          <Badge variant="lavender">Shared Zod + Stitch DSL Ready</Badge>
          <Badge variant="cream">
            Adapter: {services.auth.mode === 'demo' ? 'Demo (Mock Fixtures)' : 'AWS (Stub)'}
          </Badge>
        </div>

        <h1 className="mt-4 font-display text-3xl font-bold tracking-tight text-charcoal sm:text-4xl">
          Crochet Studio AI
        </h1>
        <p className="mt-2 max-w-2xl text-base text-charcoal-muted">
          Imagine it. Design it. Learn it. Crochet it. This Phase 1 foundation establishes the
          monorepo, shared TypeScript contracts, accessible pastel design system, and AWS SAM
          starter infrastructure.
        </p>

        <div className="mt-6 flex flex-wrap gap-3">
          <Button asChild variant="accent">
            <Link to="/ai-design-studio">
              <Sparkles className="h-4 w-4" aria-hidden="true" />
              Launch AI Design Studio
            </Link>
          </Button>

          <Button asChild variant="secondary">
            <Link to="/3d-crochet-studio">
              <Box className="h-4 w-4" aria-hidden="true" />
              Open 3D Crochet Studio
            </Link>
          </Button>

          <Button asChild variant="outline">
            <Link to="/pattern-studio">Preview Pattern Studio Route</Link>
          </Button>
        </div>
      </section>

      <section aria-labelledby="foundation-status-heading" className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle id="foundation-status-heading">Shared Package Check</CardTitle>
            <CardDescription>
              Live values imported from <code>@crochet-studio/shared</code>
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <p>
              <strong>INR integer paise formatting:</strong> <code>49950</code> paise →{' '}
              <span className="font-semibold">{samplePrice}</span>
            </p>
            <p>
              <strong>Session adapter:</strong>{' '}
              {user
                ? `${user.displayName} (${user.role}, ${services.auth.mode} fixture)`
                : `No active session (${services.auth.mode} mode)`}
            </p>
            <p>
              <strong>Demo patterns loaded:</strong>{' '}
              {appConfig.demoMode ? `${patterns?.length ?? 0} local fixture(s)` : 'Disabled (VITE_DEMO_MODE=false)'}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Non-3D Stitch Reference Preview</CardTitle>
            <CardDescription>
              Accessible text table backing future 3D Crochet Studio views
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-charcoal/15 text-charcoal">
                    <th className="py-1.5 pr-2 font-semibold">Code</th>
                    <th className="py-1.5 pr-2 font-semibold">Stitch</th>
                    <th className="py-1.5 pr-2 font-semibold">Consumes</th>
                    <th className="py-1.5 font-semibold">Produces</th>
                  </tr>
                </thead>
                <tbody>
                  {PREVIEW_STITCHES.map((code) => {
                    const def = STITCH_DEFINITIONS[code];
                    return (
                      <tr key={code} className="border-b border-charcoal/10 last:border-0">
                        <td className="py-1.5 pr-2 font-mono font-medium">{def.code}</td>
                        <td className="py-1.5 pr-2">{def.name}</td>
                        <td className="py-1.5 pr-2">{def.consumes}</td>
                        <td className="py-1.5">{def.produces}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      </section>

      <section aria-labelledby="roadmap-heading" className="space-y-3">
        <h2 id="roadmap-heading" className="font-display text-xl font-bold text-charcoal">
          Ecosystem Modules
        </h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {NAV_ITEMS.filter((item) => item.to !== '/').map((item) => (
            <Link
              key={item.to}
              to={item.to}
              className="group rounded-2xl border border-charcoal/12 bg-cream/60 p-4 transition-colors hover:bg-muted-pink/30"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold text-charcoal">{item.label}</span>
                <Badge variant="lavender" className="gap-1">
                  <Lock className="h-3 w-3" aria-hidden="true" />
                  Phase {item.phase}
                </Badge>
              </div>
              <p className="mt-1.5 text-xs text-charcoal-muted">{item.summary}</p>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
