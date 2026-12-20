import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const badgeVariants = cva(
  'inline-flex items-center rounded-full border border-charcoal/15 px-2.5 py-0.5 text-xs font-medium text-charcoal',
  {
    variants: {
      variant: {
        cream: 'bg-cream',
        rose: 'bg-muted-pink',
        lavender: 'bg-lavender',
        sage: 'bg-sage',
        charcoal: 'bg-charcoal text-ivory border-transparent',
      },
    },
    defaultVariants: {
      variant: 'cream',
    },
  },
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

export function Badge({ className, variant, ...props }: BadgeProps): React.JSX.Element {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />;
}
