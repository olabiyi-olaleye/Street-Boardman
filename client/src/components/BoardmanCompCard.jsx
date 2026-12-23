import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { StatusBadge } from './ui/status-badge';
import { categoryLabel } from '../lib/category';
import { naira } from '../lib/money';

// FEAT-070: what a Boardman needs to do next with each competition. Only
// the Boardman can close betting or submit the result, so those are "needs
// you"; everything with staff or the clock is "waiting".
const FINISHED = ['COMPLETED', 'CANCELLED_REFUNDED'];
export function groupOf(c, now = Date.now()) {
  if (FINISHED.includes(c.status)) return 'finished';
  if (c.status === 'BETTING_CLOSED') return 'needs';
  if (c.status === 'BETTING_OPEN' && new Date(c.bettingDeadline).getTime() <= now) return 'needs';
  return 'waiting';
}

export default function BoardmanCompCard({ competition: c }) {
  const { t } = useTranslation('boardman');
  const needs = groupOf(c) === 'needs';
  return (
    <Link
      to={`/boardman/competitions/${c.id}`}
      className="mb-2.5 flex flex-col gap-1.5 rounded-[18px] bg-surface p-4 text-ink no-underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
    >
      <div className="flex items-center justify-between gap-2">
        <strong className="text-base">{c.title}</strong>
        <StatusBadge kind="competition" status={c.status} />
      </div>
      <p className="m-0 text-[13px] text-muted">
        {t('active.closes', { category: categoryLabel(t, c.category), date: new Date(c.bettingDeadline).toLocaleString() })}
      </p>
      {c.pool?.totalPool != null && <p className="m-0 text-[13px] font-semibold tabular-nums">{t('active.pot', { pool: naira(c.pool.totalPool) })}</p>}
      {needs && (
        <p className="m-0 mt-1 rounded-xl bg-ink px-3 py-2 text-[13px] font-semibold text-on-ink">
          {c.status === 'BETTING_CLOSED' ? t('active.nextSubmit') : t('active.nextClose')}
        </p>
      )}
    </Link>
  );
}
