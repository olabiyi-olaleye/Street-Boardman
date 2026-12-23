import * as React from 'react';
import { cva } from 'class-variance-authority';
import { cn } from '../../lib/utils';

// FEAT-067: one chip per meaning, always with a dot and words so colour is
// never the only signal. green = open/good, amber = waiting, red = needs
// attention, grey = closed out, ink = settled, lime = a win.
const badgeVariants = cva(
  'inline-flex h-7 shrink-0 items-center gap-1.5 rounded-full px-2.5 text-xs font-semibold whitespace-nowrap',
  {
    variants: {
      variant: {
        open: 'bg-[#e3f1e6] text-[#1f5a37]',
        ink: 'border border-ink bg-transparent text-ink',
        pending: 'bg-[#fbebc8] text-[#7a4f00]',
        disputed: 'bg-[#f7ded8] text-[#8e2f1c]',
        done: 'bg-ink text-on-ink',
        closed: 'bg-[#e6e1d6] text-muted',
        won: 'bg-lime text-ink',
        lost: 'bg-[#f7ded8] text-[#8e2f1c]',
        trust: 'bg-ink text-on-ink',
      },
    },
    defaultVariants: {
      variant: 'open',
    },
  }
);

const DOT = {
  open: 'bg-won',
  ink: 'bg-ink',
  pending: 'bg-[#b7791f]',
  disputed: 'bg-risk',
  done: 'bg-lime',
  closed: 'bg-[#7d8a82]',
  won: 'bg-ink',
  lost: 'bg-risk',
};

const Badge = React.forwardRef(({ className, variant = 'open', children, ...props }, ref) => (
  <span ref={ref} className={cn(badgeVariants({ variant }), className)} {...props}>
    {DOT[variant] && <span aria-hidden="true" className={cn('size-[7px] rounded-full', DOT[variant])} />}
    {children}
  </span>
));
Badge.displayName = 'Badge';

export { Badge, badgeVariants };
