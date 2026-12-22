import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { api } from '../../api/client';
import TopBar from '../../components/TopBar';
import BottomNav from '../../components/BottomNav';
import { Card } from '../../components/ui/card';
import { Page } from '../../components/ui/page';

const BETTER_STEPS = ['signedUp', 'deposited', 'placedBet', 'placedRepeatBets'];
const BOARDMAN_STEPS = ['applied', 'approved', 'createdCompetition', 'completedCompetition'];
const ACTIVITY = ['newBetters', 'newBoardmen', 'activeBetters', 'betsPlaced', 'competitionsCreated', 'disputesOpened'];

// Each step shows what share of the previous step got that far, so the
// biggest drop-off in the pilot is visible at a glance (FEAT-064).
function Funnel({ title, steps, counts, labelKey }) {
  const { t } = useTranslation('admin');
  return (
    <>
      <h2 className="mt-6">{title}</h2>
      {steps.map((step, i) => {
        const previous = i === 0 ? null : counts[steps[i - 1]];
        const share = previous ? Math.round((counts[step] / previous) * 100) : null;
        return (
          <Card key={step}>
            <span className="text-sm text-muted">{t(`${labelKey}.${step}`)}</span>
            <strong className="float-right">
              {counts[step]}
              {share !== null && <span className="text-sm text-muted font-normal"> ({t('pilot.ofPrevious', { share })})</span>}
            </strong>
          </Card>
        );
      })}
    </>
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
      <TopBar title={t('pilot.title')} />
      <Page>
        <p className="text-sm text-muted">{t('pilot.intro')}</p>
        <Funnel title={t('pilot.bettersTitle')} steps={BETTER_STEPS} counts={metrics.betters} labelKey="pilot.betters" />
        <Funnel title={t('pilot.boardmenTitle')} steps={BOARDMAN_STEPS} counts={metrics.boardmen} labelKey="pilot.boardmen" />

        <h2 className="mt-6">{t('pilot.activityTitle')}</h2>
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
                  <th className="text-left font-normal py-1" scope="row">{t(`pilot.activity.${key}`)}</th>
                  <td className="text-right">{metrics.activity.last7Days[key]}</td>
                  <td className="text-right">{metrics.activity.last30Days[key]}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      </Page>
      <BottomNav role="ADMIN" />
    </>
  );
}
