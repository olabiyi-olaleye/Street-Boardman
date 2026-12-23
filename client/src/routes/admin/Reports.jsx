import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { api } from '../../api/client';
import AdminLayout from '../../components/AdminLayout';
import { Kpi, KpiRow } from '../../components/AdminKit';
import { naira } from '../../lib/money';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { Label } from '../../components/ui/label';

// Local calendar date: toISOString() is UTC, which turned 1 December into
// 30 November for anyone ahead of UTC (Lagos is UTC+1).
const day = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

// FEAT-082: the money summary (/admin/reports/summary, TASK-044) and the
// payout balance check had no screen; finance had to call the API. One
// page answers "how much came in, went out and did we earn" for a period,
// and whether the payout account can cover what is still owed.
export default function Reports() {
  const { t } = useTranslation('admin');
  const today = new Date();
  const [from, setFrom] = useState(day(new Date(today.getFullYear(), today.getMonth(), 1)));
  const [to, setTo] = useState(day(new Date(today.getFullYear(), today.getMonth(), today.getDate() + 1)));
  const [report, setReport] = useState(null);
  const [float, setFloat] = useState(null);
  const [error, setError] = useState('');

  const load = useCallback(() => {
    setError('');
    api.get(`/admin/reports/summary?from=${from}&to=${to}`).then((d) => setReport(d.report)).catch((err) => setError(err.message));
  }, [from, to]);
  useEffect(() => { load(); }, [load]);
  useEffect(() => { api.get('/admin/payouts/float').then((d) => setFloat(d.float)).catch(() => {}); }, []);

  return (
    <AdminLayout title={t('reports.title')}>
      <form className="mb-5 flex flex-wrap items-end gap-3" onSubmit={(e) => { e.preventDefault(); load(); }}>
        <div>
          <Label htmlFor="report-from">{t('reports.from')}</Label>
          <Input id="report-from" type="date" value={from} onChange={(e) => setFrom(e.target.value)} className="py-2.5" />
        </div>
        <div>
          <Label htmlFor="report-to">{t('reports.to')}</Label>
          <Input id="report-to" type="date" value={to} onChange={(e) => setTo(e.target.value)} className="py-2.5" />
        </div>
      </form>
      {error && <div className="error-banner" role="alert">{error}</div>}

      {report && (
        <>
          <h2 className="mb-3 mt-0 text-lg font-bold">{t('reports.moneyIn')}</h2>
          <KpiRow>
            <Kpi highlight label={t('reports.platformCommission')} value={naira(report.commission.platform)} />
            <Kpi label={t('reports.staked', { count: report.betting.bets })} value={naira(report.betting.staked)} />
            <Kpi label={t('reports.deposits', { count: report.deposits.count })} value={naira(report.deposits.total)} />
            <Kpi label={t('reports.bettors')} value={report.betting.uniqueBettors} />
          </KpiRow>
          <h2 className="mb-3 mt-0 text-lg font-bold">{t('reports.moneyOut')}</h2>
          <KpiRow>
            <Kpi label={t('reports.winnings')} value={naira(report.payouts.winnings)} />
            <Kpi label={t('reports.refunds')} value={naira(report.payouts.refunds)} />
            <Kpi label={t('reports.boardmanCommission')} value={naira(report.commission.boardmen)} />
            <Kpi label={t('reports.withdrawalsPaid', { count: report.withdrawals.paidCount })} value={naira(report.withdrawals.paidTotal)} />
            <Kpi label={t('reports.adjustments')} value={naira(report.manualAdjustments)} />
          </KpiRow>
        </>
      )}

      {float && (
        <section aria-labelledby="float-title" className="mb-5 rounded-[20px] bg-surface p-5">
          <h2 id="float-title" className="mb-1 mt-0 text-lg font-bold">{t('reports.floatTitle')}</h2>
          <p className="mb-3 mt-0 text-sm text-muted">
            {float.live ? (float.low ? t('reports.floatLow') : t('reports.floatOk')) : t('reports.floatDemo')}
          </p>
          <KpiRow>
            <Kpi label={t('reports.owed')} value={naira(float.owedNgn)} />
            {float.live && <Kpi label={t('reports.balance')} value={naira(float.balanceNgn)} />}
          </KpiRow>
          {report && <p className="m-0 text-xs text-muted">{t('reports.waiting', { count: report.withdrawals.outstandingCount })}</p>}
        </section>
      )}
      <Button variant="secondary" size="sm" onClick={load}>{t('reports.refresh')}</Button>
    </AdminLayout>
  );
}
