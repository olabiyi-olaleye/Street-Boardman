import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { cn } from '../lib/utils';
import { Icon, Wordmark } from './icons';

// FEAT-068: the logged-out screens (landing, login, shared ticket) sit on a
// full-bleed ink ground so they read as the "front door" rather than another
// app screen. Like AdminLayout it covers the window instead of #root's
// column; the content itself stays phone-width.
export function InkScreen({ back, glow = true, center = false, children }) {
  return (
    <div className="fixed inset-0 z-10 overflow-y-auto bg-ink text-on-ink">
      {glow && (
        <div aria-hidden="true" className="pointer-events-none fixed inset-0 overflow-hidden">
          <div className="absolute -left-32 top-10 size-[360px] rounded-full bg-won opacity-70 blur-[70px]" />
          <div className="absolute -right-28 top-[420px] size-[260px] rounded-full bg-lime opacity-30 blur-[90px]" />
        </div>
      )}
      <main
        id="main-content"
        tabIndex={-1}
        className="relative mx-auto flex min-h-full max-w-[480px] flex-col gap-5 px-6 pb-8 pt-12 outline-none"
      >
        <div className={cn('flex items-center gap-3', center && 'justify-center')}>
          {back && <BackLink to={back} onInk />}
          <Link to="/" className="text-on-ink no-underline">
            <Wordmark className="text-[22px]" />
          </Link>
        </div>
        {children}
      </main>
    </div>
  );
}

// 44px square back button used across the start flow (and Feedback, which
// closes back to where the tester was).
export function BackLink({ to, state, onInk = false, icon = 'back', label, onClick }) {
  const { t } = useTranslation('common');
  const cls = cn(
    'flex size-11 shrink-0 items-center justify-center rounded-[14px] no-underline focus-visible:outline-2 focus-visible:outline-offset-2',
    onInk ? 'bg-on-ink/10 text-on-ink focus-visible:outline-lime' : 'border-none bg-surface text-ink focus-visible:outline-ink'
  );
  const content = <Icon name={icon} size={20} strokeWidth={2.2} />;
  if (onClick) {
    return <button type="button" onClick={onClick} aria-label={label || t('back')} className={cn(cls, 'cursor-pointer')}>{content}</button>;
  }
  return <Link to={to} state={state} aria-label={label || t('back')} className={cls}>{content}</Link>;
}

// Field overrides for inputs on the ink ground: translucent box, lime focus.
export const onInkField = 'border-on-ink/30 bg-ink/55 text-on-ink placeholder:text-on-ink-muted focus:border-lime focus-visible:ring-lime/30';
