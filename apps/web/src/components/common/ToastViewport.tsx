import * as React from 'react';
import { X } from 'lucide-react';
import { useToastStore } from '@/stores/toastStore';
import { cn } from '@/lib/utils';

export function ToastViewport(): React.JSX.Element {
  const { toasts, dismiss } = useToastStore();

  if (toasts.length === 0) return <></>;

  return (
    <div
      aria-live="polite"
      aria-label="Notifications"
      className="fixed bottom-4 right-4 z-50 flex w-[calc(100%-2rem)] max-w-sm flex-col gap-2"
    >
      {toasts.map((toast) => (
        <div
          key={toast.id}
          role="status"
          className={cn(
            'flex items-start justify-between gap-3 rounded-xl border border-charcoal/15 p-3.5 text-sm text-charcoal shadow-lg',
            toast.variant === 'success' && 'bg-sage',
            toast.variant === 'error' && 'bg-muted-pink',
            toast.variant === 'info' && 'bg-lavender',
          )}
        >
          <div>
            <p className="font-semibold">{toast.title}</p>
            {toast.description && <p className="mt-0.5 text-xs text-charcoal">{toast.description}</p>}
          </div>
          <button
            type="button"
            onClick={() => dismiss(toast.id)}
            aria-label="Dismiss notification"
            className="rounded p-0.5 text-charcoal hover:bg-ivory/50 cursor-pointer"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      ))}
    </div>
  );
}
