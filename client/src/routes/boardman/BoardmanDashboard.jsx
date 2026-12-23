import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { api } from '../../api/client';
import TopBar from '../../components/TopBar';
import BottomNav from '../../components/BottomNav';
import BoardmanCompCard, { groupOf } from '../../components/BoardmanCompCard';
import { Icon } from '../../components/icons';
import { useAuth } from '../../context/AuthContext';
import { Page } from '../../components/ui/page';
import { naira } from '../../lib/money';

// FEAT-070: commission balance and Create in the header panel; below it
// only the competitions waiting on the Boardman, so the dashboard answers
// "what do I need to do now".
export default function BoardmanDashboard() {
  const { t } = useTranslation('boardman');
  const { user, boardmanProfile } = useAuth();
  const [wallet, setWallet] = useState(null);
  const [competitions, setCompetitions] = useState([]);

  useEffect(() => {
    api.get('/wallet/me').then((d) => setWallet(d.wallet));
    api.get('/competitions/mine/list').then((d) => setCompetitions(d.competitions));
  }, []);

  const isApproved = boardmanProfile?.approvalStatus === 'APPROVED';
  const needs = competitions.filter((c) => groupOf(c) === 'needs');
  const running = competitions.filter((c) => groupOf(c) === 'waiting');

  return (
    <>
      <TopBar title={t('dashboard.welcome', { name: user?.fullName })}>
        <div className="mt-4 flex items-end justify-between gap-3">
          <div className="min-w-0">
            <p className="m-0 text-[13px] text-on-ink-muted">{t('dashboard.commissionBalance')}</p>
            <p className="mb-0 mt-1 font-display text-[42px] font-extrabold leading-none tracking-[-0.03em] tabular-nums">
              {wallet ? naira(wallet.balance) : '₦…'}
            </p>
          </div>
          {isApproved && (
            <Link
              to="/boardman/create"
              className="flex h-[46px] shrink-0 items-center gap-1.5 rounded-[14px] bg-cream px-4 font-bold text-ink no-underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime"
            >
              <Icon name="plus" size={18} strokeWidth={2.4} />
              {t('dashboard.create')}
            </Link>
          )}
        </div>
      </TopBar>
      <Page>
        {!isApproved && (
          <div className="notice-banner" role="status">
            {t('dashboard.notApproved', {
              status: t(`common:status.approval.${boardmanProfile?.approvalStatus}`, { defaultValue: boardmanProfile?.approvalStatus }),
            })}
          </div>
        )}

        <div className="mb-3 flex items-baseline justify-between">
          <h2 className="m-0 text-xl font-bold">{t('dashboard.needsYou', { count: needs.length })}</h2>
          <Link to="/boardman/active" className="text-[13px] font-semibold text-ink">{t('dashboard.seeAll')}</Link>
        </div>
        {competitions.length === 0 && <p className="text-sm text-muted">{t('dashboard.none')}</p>}
        {competitions.length > 0 && needs.length === 0 && (
          <p className="text-sm text-muted">{t('dashboard.nothingNeeded', { count: running.length })}</p>
        )}
        {needs.slice(0, 5).map((c) => <BoardmanCompCard key={c.id} competition={c} />)}
      </Page>
      <BottomNav role="BOARDMAN" />
    </>
  );
}
