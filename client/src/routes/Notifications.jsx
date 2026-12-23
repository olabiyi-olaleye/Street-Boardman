import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import TopBar from '../components/TopBar';
import BottomNav from '../components/BottomNav';
import { Page } from '../components/ui/page';
import { cn } from '../lib/utils';

const HOME = { BETTER: '/better', BOARDMAN: '/boardman', ADMIN: '/admin' };

// FEAT-078: SMS is off until the Termii sender ID is approved, so the app
// had no way to tell anyone they won, were refunded or got paid. The server
// already records every message; this is where they're read. Messages
// unread on arrival stay highlighted for this visit, then are marked read.
export default function Notifications() {
  const { t } = useTranslation('common');
  const { user } = useAuth();
  const [items, setItems] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api.get('/notifications/me')
      .then((d) => {
        setItems(d.notifications);
        if (d.unread > 0) api.patch('/notifications/me/read-all').catch(() => {});
      })
      .catch((err) => setError(err.message));
  }, []);

  return (
    <>
      <TopBar title={t('notifications.title')} back={HOME[user?.role]} />
      <Page>
        {error && <div className="error-banner" role="alert">{error}</div>}
        {items?.length === 0 && (
          <div className="rounded-[20px] bg-surface p-5 text-center">
            <p className="m-0 font-bold">{t('notifications.emptyTitle')}</p>
            <p className="mb-0 mt-1 text-sm text-muted">{t('notifications.emptyText')}</p>
          </div>
        )}
        {items?.length > 0 && (
          <ul className="m-0 flex list-none flex-col gap-2 p-0">
            {items.map((n) => (
              <li key={n.id} className={cn('rounded-[20px] p-4', n.readAt ? 'bg-surface' : 'border-[1.5px] border-ink bg-lime/30')}>
                <div className="mb-1 flex items-center justify-between gap-3">
                  <h2 className="m-0 text-[15px] font-bold">
                    {t(`notifications.types.${n.type}`, { defaultValue: t('notifications.types.OTHER') })}
                  </h2>
                  {!n.readAt && <span className="text-[11px] font-bold uppercase tracking-[0.08em]">{t('notifications.new')}</span>}
                </div>
                <p className="m-0 text-sm leading-normal">{n.message}</p>
                <p className="mb-0 mt-1.5 text-xs text-muted">{new Date(n.createdAt).toLocaleString()}</p>
              </li>
            ))}
          </ul>
        )}
      </Page>
      {user?.role !== 'ADMIN' && <BottomNav role={user?.role} />}
    </>
  );
}
