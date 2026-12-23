import { NavLink } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { cn } from '../lib/utils';
import { Icon } from './icons';

const NAV_ITEMS = {
  BETTER: [
    { to: '/better', labelKey: 'nav.better.home', icon: 'home', end: true },
    { to: '/better/competitions', labelKey: 'nav.better.bet', icon: 'board' },
    { to: '/better/my-bets', labelKey: 'nav.better.myBets', icon: 'ticket' },
    { to: '/better/wallet', labelKey: 'nav.better.wallet', icon: 'wallet' },
    { to: '/better/profile', labelKey: 'nav.better.profile', icon: 'user' },
  ],
  BOARDMAN: [
    { to: '/boardman', labelKey: 'nav.boardman.dashboard', icon: 'grid', end: true },
    { to: '/boardman/create', labelKey: 'nav.boardman.create', icon: 'plus', accent: true },
    { to: '/boardman/active', labelKey: 'nav.boardman.active', icon: 'board' },
    { to: '/boardman/wallet', labelKey: 'nav.boardman.wallet', icon: 'wallet' },
    { to: '/boardman/profile', labelKey: 'nav.boardman.profile', icon: 'user' },
  ],
};

// FEAT-067: a floating ink bar. It stays position:fixed — a sibling, not a
// descendant, of #root — so its max widths track client/index.html's shell
// breakpoints (FEAT-050). Admin uses the side menu (AdminLayout) instead.
export default function BottomNav({ role }) {
  const { t } = useTranslation('common');
  const items = NAV_ITEMS[role] || [];
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-20 mx-auto w-full max-w-[480px] px-4 pb-[calc(16px+env(safe-area-inset-bottom))] sm:max-w-[640px] md:max-w-[760px] lg:max-w-[880px]">
      <nav
        aria-label={t('nav.main')}
        className="pointer-events-auto mx-auto flex h-16 max-w-[520px] items-center justify-around rounded-[22px] bg-ink px-1.5 shadow-[0_12px_30px_rgba(15,42,31,0.28)]"
      >
        {items.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            className={({ isActive }) =>
              cn(
                'flex h-[52px] min-w-[60px] flex-col items-center justify-center gap-0.5 rounded-2xl px-1 text-[11px] font-semibold no-underline focus-visible:outline-2 focus-visible:outline-lime',
                item.accent
                  ? 'bg-lime text-ink'
                  : isActive
                    ? 'bg-lime/15 text-lime'
                    : 'text-on-ink-muted hover:text-on-ink'
              )
            }
          >
            <Icon name={item.icon} size={22} />
            {t(item.labelKey)}
          </NavLink>
        ))}
      </nav>
    </div>
  );
}
