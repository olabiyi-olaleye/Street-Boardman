import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { api } from '../../api/client';
import TopBar from '../../components/TopBar';
import BottomNav from '../../components/BottomNav';
import CompetitionCard from '../../components/CompetitionCard';
import { Icon } from '../../components/icons';
import { useAuth } from '../../context/AuthContext';
import { Page } from '../../components/ui/page';
import { naira } from '../../lib/money';

// FEAT-069: balance and Deposit live in the header panel so the first
// thing a Better sees is what they can bet with; the open competitions
// follow as cards with pot and trust.
export default function BetterHome() {
  const { t } = useTranslation('better');
  const { user } = useAuth();
  const [wallet, setWallet] = useState(null);
  const [competitions, setCompetitions] = useState([]);

  useEffect(() => {
    api.get('/wallet/me').then((d) => setWallet(d.wallet));
    api.get('/competitions').then((d) => setCompetitions(d.competitions.slice(0, 3)));
  }, []);

  return (
    <>
      <TopBar title={t('home.welcome', { name: user?.fullName })}>
        <div className="mt-4 flex items-end justify-between gap-3">
          <div className="min-w-0">
            <p className="m-0 text-[13px] text-on-ink-muted">{t('home.walletBalance')}</p>
            <p className="mb-0 mt-1 font-display text-[42px] font-extrabold leading-none tracking-[-0.03em] tabular-nums">
              {wallet ? naira(wallet.balance) : '₦…'}
            </p>
          </div>
          <Link
            to="/better/deposit"
            className="flex h-[46px] shrink-0 items-center gap-1.5 rounded-[14px] bg-lime px-[18px] font-bold text-ink no-underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime"
          >
            <Icon name="plus" size={18} strokeWidth={2.4} />
            {t('home.deposit')}
          </Link>
        </div>
      </TopBar>
      <Page>
        <div className="mb-3 flex items-baseline justify-between">
          <h2 className="m-0 text-xl font-bold">{t('home.openCompetitions')}</h2>
          <Link to="/better/competitions" className="text-[13px] font-semibold text-ink">{t('home.seeAll')}</Link>
        </div>
        {competitions.length === 0 && <p className="text-sm text-muted">{t('home.noneOpen')}</p>}
        {competitions.map((c) => (
          <CompetitionCard key={c.id} competition={c} to={`/better/competitions/${c.id}`} />
        ))}
      </Page>
      <BottomNav role="BETTER" />
    </>
  );
}
