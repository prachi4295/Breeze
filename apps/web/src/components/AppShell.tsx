import * as React from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { LogOut, Menu, X } from 'lucide-react';
import { Badge, Button, ToastViewport } from '@/components/common';
import { appConfig } from '@/config/env';
import { NAV_ITEMS } from '@/config/navigation';
import { useAuthStore } from '@/stores/authStore';
import { useUiStore } from '@/stores/uiStore';
import { cn } from '@/lib/utils';

export function AppShell(): React.JSX.Element {
  const { mobileNavOpen, setMobileNavOpen, toggleMobileNav } = useUiStore();
  const { user, signOut } = useAuthStore();
  const navigate = useNavigate();

  const visibleNavItems = NAV_ITEMS.filter(
    (item) => !item.roles || (user && item.roles.includes(user.role)),
  );

  const handleSignOut = async (): Promise<void> => {
    await signOut();
    navigate('/');
  };

  return (
    <div className="min-h-screen bg-ivory text-charcoal flex flex-col">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-charcoal focus:px-4 focus:py-2 focus:text-ivory"
      >
        Skip to main content
      </a>

      <header className="sticky top-0 z-30 border-b border-charcoal/12 bg-ivory/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <Button
              variant="ghost"
              size="icon"
              className="lg:hidden"
              onClick={toggleMobileNav}
              aria-label={mobileNavOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={mobileNavOpen}
              aria-controls="primary-sidebar"
            >
              {mobileNavOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </Button>

            <NavLink to="/dashboard" className="flex flex-col leading-tight">
              <span className="font-display text-lg font-bold tracking-tight text-charcoal">
                Crochet Studio AI
              </span>
              <span className="hidden text-xs text-charcoal-muted sm:inline">
                Imagine it. Design it. Learn it. Crochet it.
              </span>
            </NavLink>
          </div>

          <div className="flex items-center gap-2">
            {appConfig.demoMode ? (
              <Badge variant="rose">Demo Mode</Badge>
            ) : (
              <Badge variant="sage">AWS Adapter</Badge>
            )}
            {user && (
              <>
                <Badge variant="lavender" className="hidden sm:inline-flex capitalize">
                  {user.role === 'buyer' ? 'Customer' : user.role}
                </Badge>
                <Button variant="ghost" size="sm" onClick={() => void handleSignOut()}>
                  <LogOut className="h-4 w-4" aria-hidden="true" />
                  <span className="hidden sm:inline">Sign Out</span>
                </Button>
              </>
            )}
          </div>
        </div>
      </header>

      <div className="mx-auto flex w-full max-w-7xl flex-1 gap-6 px-4 py-6 sm:px-6 lg:px-8">
        <nav
          id="primary-sidebar"
          aria-label="Primary navigation"
          className={cn(
            'w-64 shrink-0 rounded-2xl border border-charcoal/12 bg-cream/75 p-3 h-fit',
            'lg:block',
            mobileNavOpen
              ? 'block fixed inset-x-4 top-20 z-40 max-h-[80vh] overflow-y-auto shadow-xl bg-ivory'
              : 'hidden',
          )}
        >
          <ul className="space-y-1">
            {visibleNavItems.map((item) => (
              <li key={item.to}>
                <NavLink
                  to={item.to}
                  onClick={() => setMobileNavOpen(false)}
                  className={({ isActive }) =>
                    cn(
                      'flex items-center justify-between rounded-xl px-3 py-2 text-sm font-medium transition-colors',
                      isActive
                        ? 'bg-muted-pink/70 text-charcoal'
                        : 'text-charcoal hover:bg-lavender/50',
                    )
                  }
                >
                  <span>{item.label}</span>
                </NavLink>
              </li>
            ))}
            {import.meta.env.DEV && (
              <li className="pt-2 mt-2 border-t border-charcoal/10">
                <NavLink
                  to="/dev/design-system"
                  onClick={() => setMobileNavOpen(false)}
                  className={({ isActive }) =>
                    cn(
                      'flex items-center justify-between rounded-xl px-3 py-2 text-xs font-medium transition-colors',
                      isActive
                        ? 'bg-sage/70 text-charcoal'
                        : 'text-charcoal-muted hover:bg-sage/40 hover:text-charcoal',
                    )
                  }
                >
                  <span>Design System (Dev)</span>
                </NavLink>
              </li>
            )}
          </ul>
        </nav>

        <main id="main-content" className="min-w-0 flex-1">
          <Outlet />
        </main>
      </div>

      <footer className="border-t border-charcoal/12 bg-cream/50 py-4">
        <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-2 px-4 text-xs text-charcoal-muted sm:flex-row sm:items-center sm:px-6 lg:px-8">
          <span>Crochet Studio AI — Imagine it. Design it. Learn it. Crochet it.</span>
          <span>Currency: INR (integer paise) · Self-hosted Playfair Display &amp; Inter</span>
        </div>
      </footer>

      <ToastViewport />
    </div>
  );
}
