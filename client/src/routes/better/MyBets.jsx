import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { api } from '../../api/client';
import TopBar from '../../components/TopBar';
import BottomNav from '../../components/BottomNav';
import { StatusBadge } from '../../components/ui/status-badge';
import { Page } from '../../components/ui/page';
import { cn } from '../../lib/utils';
import { naira } from '../../lib/money';

// FEAT-069: open bets and settled bets are different jobs (waiting vs.
// checking what happened), so they get a two-way switch instead of one
// long mixed list.
const TABS = ['open', 'settled'];

export default function MyBets() {
  const { t } = useTranslation('better');
  const [bets, setBets] = useState([]);
  const [tab, setTab] = useState('open');

  useEffect(() => {
    api.get('/bets/me').then((d) => setBets(d.bets));
  }, []);

  const shown = bets.filter((b) => (tab === 'open' ? b.status === 'OPEN' : b.status !== 'OPEN'));

  return (
    <>
      <TopBar title={t('myBets.title')} />
      <Page>
        <div role="group" aria-label={t('myBets.show')} className="mb-4 grid grid-cols-2 rounded-[14px] bg-[#e6e1d6] p-1">
          {TABS.map((key) => (
            <button
              key={key}
              type="button"
              aria-pressed={tab === key}
              onClick={() => setTab(key)}
              className={cn(
                'h-10 cursor-pointer rounded-[10px] border-none text-sm font-semibold focus-visible:outline-2 focus-visible:outline-ink',
                tab === key ? 'bg-surface text-ink shadow-sm' : 'bg-transparent text-muted'
              )}
            >
              {t(`myBets.tabs.${key}`, { count: bets.filter((b) => (key === 'open' ? b.status === 'OPEN' : b.status !== 'OPEN')).length })}
            </button>
          ))}
        </div>
        {bets.length === 0 && <p className="text-sm text-muted">{t('myBets.none')}</p>}
        {bets.length > 0 && shown.length === 0 && <p className="text-sm text-muted">{t(`myBets.empty.${tab}`)}</p>}
        {shown.map((bet) => (
          <Link
            key={bet.id}
            to={`/better/my-bets/${bet.betCode}`}
            className="mb-2.5 flex flex-col gap-2 rounded-[18px] bg-surface p-4 text-ink no-underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
          >
            <div className="flex items-center justify-between gap-2">
              <strong className="text-base">{bet.betOption.competition.title}</strong>
              <StatusBadge kind="bet" status={bet.status} />
            </div>
            <div className="flex justify-between gap-3 text-[13px] text-muted tabular-nums">
              <span>{bet.betOption.label} · {t('myBets.stake', { amount: Number(bet.stake).toLocaleString() })}</span>
              {bet.status === 'WON' && <strong className="text-won">+{naira(bet.potentialPayout)}</strong>}
            </div>
            <span className="text-[11px] font-semibold tracking-[0.1em] text-muted">{bet.betCode}</span>
          </Link>
        ))}
      </Page>
      <BottomNav role="BETTER" />
    </>
  );
}
