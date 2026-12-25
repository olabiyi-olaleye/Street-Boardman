import * as React from 'react';
import { useTranslation } from 'react-i18next';
import { cn } from '../../lib/utils';
import { Icon } from '../icons';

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

// A PIN or password box with an eye button to show what was typed (FEAT-110):
// fat-fingered PINs on a phone keypad are the commonest login failure. The
// button is a real toggle (aria-pressed) with a fixed label, sits inside the
// box with a 48px tap area, and starts hidden every time the screen opens.
const PasswordInput = React.forwardRef(({ className, toggleClassName, kind = 'pin', id, ...props }, ref) => {
  const { t } = useTranslation('common');
  const [shown, setShown] = React.useState(false);
  return (
    <div className="relative">
      <Input ref={ref} id={id} type={shown ? 'text' : 'password'} className={cn('pr-12', className)} {...props} />
      <button
        type="button"
        onClick={() => setShown((v) => !v)}
        aria-controls={id}
        aria-pressed={shown}
        aria-label={t(`passwordToggle.${kind}`)}
        className={cn(
          'absolute inset-y-0 right-0 flex w-12 items-center justify-center rounded-r-[14px] text-muted hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink/30',
          toggleClassName
        )}
      >
        <Icon name={shown ? 'eyeOff' : 'eye'} size={20} />
      </button>
    </div>
  );
});
PasswordInput.displayName = 'PasswordInput';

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

export { Input, PasswordInput, Select, Textarea };
