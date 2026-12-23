import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { api } from '../../api/client';
import AdminLayout from '../../components/AdminLayout';
import { Card } from '../../components/ui/card';
import { Page } from '../../components/ui/page';

const BETTER_STEPS = ['signedUp', 'deposited', 'placedBet', 'placedRepeatBets'];
const BOARDMAN_STEPS = ['applied', 'approved', 'createdCompetition', 'completedCompetition'];
const ACTIVITY = ['newBetters', 'newBoardmen', 'activeBetters', 'betsPlaced', 'competitionsCreated', 'disputesOpened'];

// Each step shows what share of the previous step got that far, so the
// biggest drop-off in the pilot is visible at a glance (FEAT-064).
// FEAT-071: drawn as bars against the first step, so the drop-off reads as
// a shrinking shape; the share-of-previous number stays beside each count.
function Funnel({ title, steps, counts, labelKey }) {
  const { t } = useTranslation('admin');
  const top = counts[steps[0]] || 0;
  return (
    <section className="flex flex-col gap-3 rounded-[20px] bg-surface p-5">
      <h2 className="m-0 text-lg font-bold">{title}</h2>
      {steps.map((step, i) => {
        const previous = i === 0 ? null : counts[steps[i - 1]];
        const share = previous ? Math.round((counts[step] / previous) * 100) : null;
        const width = top ? Math.max(2, Math.round((counts[step] / top) * 100)) : 0;
        return (
          <div key={step}>
            <div className="mb-1 flex items-baseline justify-between gap-3 text-sm">
              <span>{t(`${labelKey}.${step}`)}</span>
              <strong className="tabular-nums">
                {counts[step]}
                {share !== null && <span className="text-xs font-normal text-muted"> ({t('pilot.ofPrevious', { share })})</span>}
              </strong>
            </div>
            <span aria-hidden="true" className="block h-3 rounded-md bg-line">
              <span className={`block h-3 rounded-md ${i === 0 ? 'bg-ink' : 'bg-won'}`} style={{ width: `${width}%` }} />
            </span>
          </div>
        );
      })}
    </section>
  );
}

export default function PilotMetrics() {
  const { t } = useTranslation('admin');
  const [metrics, setMetrics] = useState(null);

  useEffect(() => {
    api.get('/admin/pilot-metrics').then((d) => setMetrics(d.metrics));
  }, []);

  if (!metrics) return <Page role="status">Loading...</Page>;

  return (
    <>
      <AdminLayout title={t('pilot.title')}>
        <p className="mb-4 mt-0 text-sm text-muted">{t('pilot.intro')}</p>
        <div className="mb-6 grid gap-3 lg:grid-cols-2">
          <Funnel title={t('pilot.bettersTitle')} steps={BETTER_STEPS} counts={metrics.betters} labelKey="pilot.betters" />
          <Funnel title={t('pilot.boardmenTitle')} steps={BOARDMAN_STEPS} counts={metrics.boardmen} labelKey="pilot.boardmen" />
        </div>

        <h2 className="mb-3 mt-0 text-lg font-bold">{t('pilot.activityTitle')}</h2>
        <Card>
          <table className="w-full text-sm">
            <thead>
              <tr>
                <th className="text-left font-normal text-muted" scope="col"><span className="sr-only">{t('pilot.measure')}</span></th>
                <th className="text-right" scope="col">{t('pilot.last7Days')}</th>
                <th className="text-right" scope="col">{t('pilot.last30Days')}</th>
              </tr>
            </thead>
            <tbody>
              {ACTIVITY.map((key) => (
                <tr key={key}>
                  <th className="border-t border-line py-2.5 text-left font-normal" scope="row">{t(`pilot.activity.${key}`)}</th>
                  <td className="border-t border-line py-2.5 text-right tabular-nums">{metrics.activity.last7Days[key]}</td>
                  <td className="border-t border-line py-2.5 text-right tabular-nums">{metrics.activity.last30Days[key]}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      </AdminLayout>
    </>
  );
}
