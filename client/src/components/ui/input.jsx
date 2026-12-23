import * as React from 'react';
import { cn } from '../../lib/utils';

// Input/Select/Textarea share one box style. The outline colour keeps the
// 3:1 contrast WCAG 1.4.11 asks of field boundaries (FEAT-052); focus
// thickens it to ink so the active field is obvious in sunlight (FEAT-067).
// Placeholders use full-strength muted: at 80% they were 4.2:1 on white,
// under the 4.5:1 WCAG 1.4.3 asks of text (FEAT-092); now 6.9:1.
const fieldBoxClasses =
  'w-full rounded-[14px] border-[1.5px] border-border bg-surface px-3.5 py-3.5 text-base text-ink placeholder:text-muted focus:border-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-ink/20';

const Input = React.forwardRef(({ className, type, ...props }, ref) => (
  <input type={type} ref={ref} className={cn(fieldBoxClasses, className)} {...props} />
));
Input.displayName = 'Input';

const Select = React.forwardRef(({ className, children, ...props }, ref) => (
  <select ref={ref} className={cn(fieldBoxClasses, className)} {...props}>
    {children}
  </select>
));
Select.displayName = 'Select';

const Textarea = React.forwardRef(({ className, ...props }, ref) => (
  <textarea ref={ref} className={cn(fieldBoxClasses, className)} {...props} />
));
Textarea.displayName = 'Textarea';

export { Input, Select, Textarea };
