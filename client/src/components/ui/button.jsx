import * as React from 'react';
import { Slot } from '@radix-ui/react-slot';
import { cva } from 'class-variance-authority';
import { cn } from '../../lib/utils';

// FEAT-067: full-width mobile CTAs. `money` (lime) is reserved for the one
// action on a screen that moves money — deposit, confirm a bet — so the
// accent keeps its meaning; everything else is ink or outline. The one
// exception is the ink start screens (FEAT-068), where an ink button would
// vanish, so their single main action is lime too.
const buttonVariants = cva(
  'mb-3 flex min-h-[52px] w-full items-center justify-center gap-2 rounded-2xl px-5 text-center text-base font-bold no-underline transition-colors focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ink disabled:cursor-not-allowed disabled:opacity-50 [&:not(button)]:cursor-pointer',
  {
    variants: {
      variant: {
        primary: 'bg-ink text-on-ink hover:bg-ink-2 active:bg-ink-2',
        money: 'bg-lime text-ink hover:brightness-95 active:brightness-90',
        secondary: 'border-[1.5px] border-ink bg-transparent text-ink hover:bg-ink/5',
        destructive: 'border-[1.5px] border-risk bg-transparent text-risk hover:bg-risk/5',
        onInk: 'bg-on-ink/12 text-on-ink hover:bg-on-ink/20',
      },
      size: {
        default: '',
        sm: 'mb-0 min-h-[40px] w-auto rounded-xl px-3.5 text-sm',
      },
    },
    defaultVariants: {
      variant: 'primary',
      size: 'default',
    },
  }
);

const Button = React.forwardRef(({ className, variant, size, asChild = false, ...props }, ref) => {
  const Comp = asChild ? Slot : 'button';
  return <Comp className={cn(buttonVariants({ variant, size }), className)} ref={ref} {...props} />;
});
Button.displayName = 'Button';

export { Button, buttonVariants };
