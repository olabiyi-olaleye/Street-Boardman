import { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { api } from '../../api/client';
import TopBar from '../../components/TopBar';
import BottomNav from '../../components/BottomNav';
import BoardmanCompCard, { groupOf } from '../../components/BoardmanCompCard';
import { Page } from '../../components/ui/page';
import { cn } from '../../lib/utils';

const TABS = ['needs', 'waiting', 'finished'];

// FEAT-070: three tabs by what the Boardman has to do, opening on
// "Needs you" whenever something is waiting on them.
export default function ActiveCompetitions() {
  const { t } = useTranslation('boardman');
  const [competitions, setCompetitions] = useState(null);
  const [tab, setTab] = useState(null);
  // Right after creating one, open the tab it landed in so it is in view.
  const { state } = useLocation();

  useEffect(() => {
    api.get('/competitions/mine/list').then((d) => setCompetitions(d.competitions));
  }, []);

  const list = competitions || [];
  const counts = Object.fromEntries(TABS.map((k) => [k, list.filter((c) => groupOf(c) === k).length]));
  const created = list.find((c) => c.id === state?.createdId);
  const active = tab || (created ? groupOf(created) : counts.needs ? 'needs' : 'waiting');
  const shown = list.filter((c) => groupOf(c) === active);

  return (
    <>
      <TopBar title={t('active.title')} />
      <Page>
        <div role="group" aria-label={t('active.show')} className="mb-4 grid grid-cols-3 rounded-[14px] bg-[#e6e1d6] p-1">
          {TABS.map((key) => (
            <button
              key={key}
              type="button"
              aria-pressed={active === key}
              onClick={() => setTab(key)}
              className={cn(
                'h-10 cursor-pointer rounded-[10px] border-none text-[13px] font-semibold focus-visible:outline-2 focus-visible:outline-ink',
                active === key ? 'bg-surface text-ink shadow-sm' : 'bg-transparent text-muted'
              )}
            >
              {t(`active.tabs.${key}`, { count: counts[key] })}
            </button>
          ))}
        </div>
        {competitions && list.length === 0 && <p className="text-sm text-muted">{t('active.none')}</p>}
        {list.length > 0 && shown.length === 0 && <p className="text-sm text-muted">{t(`active.empty.${active}`)}</p>}
        {shown.map((c) => <BoardmanCompCard key={c.id} competition={c} />)}
      </Page>
      <BottomNav role="BOARDMAN" />
    </>
  );
}
