import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { categoryLabel } from '../lib/category';
import { naira } from '../lib/money';

// FEAT-069: the one competition card (Better home + competition list). Pot
// and who runs it are on the card because those are what a Better weighs
// before tapping in; the trust chip is ink so it never competes with lime.
export default function CompetitionCard({ competition: c, to }) {
  const { t } = useTranslation('better');
  return (
    <Link
      to={to}
      className="mb-3 flex flex-col gap-2 rounded-[20px] bg-surface p-4 text-ink no-underline transition-transform active:scale-[.99] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-semibold text-muted">
          {t('competitions.closes', { category: categoryLabel(t, c.category), date: new Date(c.bettingDeadline).toLocaleString() })}
        </span>
        {c.boardman?.trustScore != null && (
          <span className="inline-flex h-6 shrink-0 items-center rounded-lg bg-ink px-2 text-[11px] font-semibold text-on-ink">
            {t('competitions.trust', { score: c.boardman.trustScore })}
          </span>
        )}
      </div>
      <h2 className="m-0 text-xl font-bold leading-tight">{c.title}</h2>
      <div className="flex flex-wrap justify-between gap-x-3 gap-y-1 text-[13px] text-muted">
        <span>{c.boardman ? t('competitions.runBy', { name: c.boardman.name }) : t('competitions.optionCount', { count: c.betOptions?.length ?? 0 })}</span>
        {c.pool && <strong className="text-ink tabular-nums">{t('competitions.inPot', { pool: naira(c.pool.totalPool) })}</strong>}
      </div>
      {c.pool?.notices?.map((n) => (
        <p key={n.code} className="m-0 rounded-xl bg-[#fbebc8] px-3 py-2 text-[13px] text-[#7a4f00]">{n.message}</p>
      ))}
    </Link>
  );
}
