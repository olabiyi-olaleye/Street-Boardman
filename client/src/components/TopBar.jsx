import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../context/AuthContext';
import { Icon } from './icons';

// FEAT-067: ink header. `back` turns the left slot into a back link so
// detail screens read as "one level down" instead of another home screen.
export default function TopBar({ title, back }) {
  const { t } = useTranslation('common');
  const { logout } = useAuth();
  const navigate = useNavigate();
  const { pathname } = useLocation();

  // Leave the protected page before clearing the user. Clearing it first
  // makes ProtectedRoute redirect to /login, racing this navigate — and
  // react-router 7 resolves that race differently from v6.
  const onLogout = async () => {
    navigate('/', { replace: true });
    await logout();
  };

  const iconBtn =
    'flex size-11 items-center justify-center rounded-[14px] bg-on-ink/10 text-on-ink no-underline hover:bg-on-ink/20 focus-visible:outline-2 focus-visible:outline-lime';

  return (
    <header className="flex items-center gap-3 bg-ink px-4 pb-4 pt-[max(16px,env(safe-area-inset-top))] text-on-ink">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-10 focus:rounded-md focus:bg-surface focus:px-3 focus:py-2 focus:text-sm focus:text-ink"
      >
        {t('skipToContent')}
      </a>
      {back && (
        <Link to={back} className={iconBtn} aria-label={t('back')}>
          <Icon name="back" />
        </Link>
      )}
      <h1 className="m-0 min-w-0 flex-1 truncate font-display text-[20px] font-extrabold tracking-tight">{title}</h1>
      {/* On every signed-in screen, so a pilot tester can say what's wrong
          where it happens; the form records which screen (FEAT-066). */}
      {pathname !== '/feedback' && (
        <Link to="/feedback" state={{ from: pathname }} className={iconBtn} aria-label={t('feedback.link')}>
          <Icon name="chat" />
        </Link>
      )}
      <button type="button" className={`${iconBtn} cursor-pointer border-none`} onClick={onLogout} aria-label={t('logOut')}>
        <Icon name="logout" />
      </button>
    </header>
  );
}
