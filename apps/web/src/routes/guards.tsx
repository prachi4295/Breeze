import * as React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import type { UserRole } from '@crochet-studio/shared';
import { EmptyState, Skeleton } from '@/components/common';
import { useAuthStore } from '@/stores/authStore';

export function RequireAuth({ children }: { children: React.ReactNode }): React.JSX.Element {
  const { user, initialized } = useAuthStore();
  const location = useLocation();

  if (!initialized) {
    return (
      <div className="mx-auto max-w-4xl space-y-4 p-8">
        <Skeleton className="h-8 w-1/3" />
        <Skeleton className="h-32 w-full" />
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  }

  return <>{children}</>;
}

export function RequireRole({
  allowed,
  children,
}: {
  allowed: readonly UserRole[];
  children: React.ReactNode;
}): React.JSX.Element {
  const { user } = useAuthStore();

  if (!user || !allowed.includes(user.role)) {
    return (
      <EmptyState
        title="Seller Portal Access Restricted"
        description="This area is visible only to accounts with the Seller role. In demo mode, you can switch your role in Profile & Settings."
      />
    );
  }

  return <>{children}</>;
}
