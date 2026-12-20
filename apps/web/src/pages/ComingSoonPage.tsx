import * as React from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Construction } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import type { NavItem } from '@/config/navigation';

interface ComingSoonPageProps {
  item: NavItem;
}

export function ComingSoonPage({ item }: ComingSoonPageProps): React.JSX.Element {
  return (
    <Card className="bg-cream">
      <CardHeader>
        <div className="flex items-center gap-2">
          <Badge variant="lavender">Coming in Phase {item.phase}</Badge>
        </div>
        <CardTitle className="mt-2 flex items-center gap-2 font-display text-2xl">
          <Construction className="h-5 w-5 text-charcoal" aria-hidden="true" />
          {item.label}
        </CardTitle>
        <CardDescription className="text-base">{item.summary}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <p className="text-sm text-charcoal">
          This route is registered in the Phase 1 shell to prevent dead links. Its interactive
          workflow, backend endpoints, and tests are scheduled for{' '}
          <strong>Phase {item.phase}</strong>.
        </p>
        <Button asChild variant="outline">
          <Link to="/">
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back to Home
          </Link>
        </Button>
      </CardContent>
    </Card>
  );
}
