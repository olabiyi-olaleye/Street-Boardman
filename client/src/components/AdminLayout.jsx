import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../context/AuthContext';
import { cn } from '../lib/utils';
import { Icon, Wordmark } from './icons';

// FEAT-067: one grouped menu reaching every admin screen (the old bottom
// bar had 4; the rest hid behind Overview buttons). Admin is a desktop tool,
// so this frame fills the window instead of #root's phone-width column; on
// phones the menu becomes a scrolling row above the content, with feedback
// and log out as icon buttons beside the wordmark so they never scroll away.
const GROUPS = [
  { key: 'today', items: [['/admin', 'overview', true], ['/admin/boardmen', 'boardmen'], ['/admin/disputes', 'disputes'], ['/admin/withdrawals', 'withdrawals']] },
  { key: 'platform', items: [['/admin/competitions', 'competitions'], ['/admin/bets', 'bets'], ['/admin/users', 'users'], ['/admin/ledger', 'ledger'], ['/admin/adjustments', 'adjustments'], ['/admin/reports', 'reports'], ['/admin/large-activity', 'largeActivity'], ['/admin/settings', 'settings']] },
  { key: 'pilot', items: [['/admin/pilot', 'pilot'], ['/admin/feedback', 'feedback']] },
  { key: 'safety', items: [['/admin/audit-logs', 'audit'], ['/admin/security', 'security']] },
];

export default function AdminLayout({ title, actions, children }) {
  const { t } = useTranslation('common');
  const { logout } = useAuth();
  const navigate = useNavigate();
  const { pathname } = useLocation();

  const onLogout = async () => {
    navigate('/', { replace: true });
    await logout();
  };

  return (
    <div className="fixed inset-0 z-10 overflow-y-auto bg-sand text-ink md:flex">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-30 focus:rounded-md focus:bg-surface focus:px-3 focus:py-2 focus:text-sm"
      >
        {t('skipToContent')}
      </a>
      <aside className="grid grid-cols-[1fr_auto] bg-ink text-on-ink md:sticky md:top-0 md:flex md:h-screen md:w-60 md:shrink-0 md:flex-col md:overflow-y-auto">
        <div className="flex items-center justify-between gap-3 px-5 pb-2 pt-5 md:pb-4 md:pt-7">
          <Link to="/admin" className="text-on-ink no-underline">
            <Wordmark className="text-xl" />
            <span className="ml-2 text-[11px] font-semibold tracking-[0.1em] text-on-ink-muted">{t('adminNav.staff')}</span>
          </Link>
        </div>
        <nav aria-label={t('adminNav.label')} className="col-span-2 row-start-2 flex gap-1 overflow-x-auto px-3 pb-3 md:flex-1 md:flex-col md:gap-4 md:overflow-visible md:pb-6">
          {GROUPS.map((group) => (
            <div key={group.key} className="flex shrink-0 gap-1 md:flex-col md:gap-0.5">
              <p className="m-0 hidden px-2.5 pb-1 text-[11px] font-semibold uppercase tracking-[0.1em] text-[#8fa197] md:block">
                {t(`adminNav.groups.${group.key}`)}
              </p>
              {group.items.map(([to, key, end]) => (
                <NavLink
                  key={to}
                  to={to}
                  end={end}
                  className={({ isActive }) =>
                    cn(
                      'flex h-10 shrink-0 items-center whitespace-nowrap rounded-[10px] px-2.5 text-sm no-underline focus-visible:outline-2 focus-visible:outline-lime',
                      isActive ? 'bg-on-ink/12 font-semibold text-on-ink' : 'text-on-ink-muted hover:text-on-ink'
                    )
                  }
                >
                  {t(`adminNav.items.${key}`)}
                </NavLink>
              ))}
            </div>
          ))}
        </nav>
        <div className="col-start-2 row-start-1 flex items-center gap-1 pr-3 pt-3 md:flex-col md:items-stretch md:px-3 md:pb-6 md:pt-0">
          {pathname !== '/feedback' && (
            <Link to="/feedback" state={{ from: pathname }} className="flex h-11 min-w-11 items-center justify-center gap-2 whitespace-nowrap rounded-[10px] px-2.5 text-sm text-on-ink-muted no-underline md:h-10 md:justify-start hover:text-on-ink">
              <Icon name="chat" size={18} /><span className="sr-only md:not-sr-only">{t('feedback.link')}</span>
            </Link>
          )}
          <button type="button" onClick={onLogout} className="flex h-11 min-w-11 cursor-pointer items-center justify-center gap-2 md:h-10 md:justify-start whitespace-nowrap rounded-[10px] border-none bg-transparent px-2.5 text-left text-sm text-on-ink-muted hover:text-on-ink">
            <Icon name="logout" size={18} /><span className="sr-only md:not-sr-only">{t('logOut')}</span>
          </button>
        </div>
      </aside>
      <main id="main-content" tabIndex={-1} className="min-w-0 flex-1 px-4 py-6 sm:px-6 md:px-10 md:py-8">
        <div className="mx-auto max-w-[1100px]">
          <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
            <h1 className="m-0 font-display text-[32px] font-extrabold tracking-tight md:text-[40px]">{title}</h1>
            {actions}
          </div>
          {children}
        </div>
      </main>
    </div>
  );
}
