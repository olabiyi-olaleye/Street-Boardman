import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { api } from '../../api/client';
import AdminLayout from '../../components/AdminLayout';
import { DataTable } from '../../components/AdminKit';
import { naira } from '../../lib/money';
import { Input } from '../../components/ui/input';
import { Label } from '../../components/ui/label';

// Local calendar date, as on the Reports page (toISOString is UTC).
const day = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

// FEAT-098: large single movements and large daily totals, for staff
// review and any AML report. It lists activity to look at; it doesn't
// say anyone did anything wrong.
// Field values are encoded, so whatever is typed into a date box can only
// ever be the value of from/to, never extra query parameters (CodeQL
// js/xss-through-dom).
export function csvHref(from, to) {
  return `/api/admin/reports/large-activity?${new URLSearchParams({ format: 'csv', from, to })}`;
}

export default function LargeActivity() {
  const { t } = useTranslation('admin');
  const today = new Date();
  const [from, setFrom] = useState(day(new Date(today.getFullYear(), today.getMonth(), today.getDate() - 30)));
  const [to, setTo] = useState(day(new Date(today.getFullYear(), today.getMonth(), today.getDate() + 1)));
  const [report, setReport] = useState(null);
  const [error, setError] = useState('');

  const load = useCallback(() => {
    setError('');
    api.get(`/admin/reports/large-activity?from=${from}&to=${to}`).then((d) => setReport(d.report)).catch((err) => setError(err.message));
  }, [from, to]);
  useEffect(() => { load(); }, [load]);

  const who = (u) => (
    <>
      <span className="font-semibold">{u.fullName}</span>
      <span className="block text-xs text-muted">{u.phone} · {t(`largeActivity.tier.${u.kycTier}`)}</span>
    </>
  );

  return (
    <AdminLayout title={t('largeActivity.title')}>
      <p className="mb-4 max-w-[720px] text-sm leading-relaxed text-muted">{t('largeActivity.intro')}</p>
      <form className="mb-5 flex flex-wrap items-end gap-3" onSubmit={(e) => { e.preventDefault(); load(); }}>
        <div>
          <Label htmlFor="large-from">{t('reports.from')}</Label>
          <Input id="large-from" type="date" value={from} onChange={(e) => setFrom(e.target.value)} className="py-2.5" />
        </div>
        <div>
          <Label htmlFor="large-to">{t('reports.to')}</Label>
          <Input id="large-to" type="date" value={to} onChange={(e) => setTo(e.target.value)} className="py-2.5" />
        </div>
        <a className="mb-2.5 text-sm font-semibold" href={csvHref(from, to)}>
          {t('largeActivity.downloadCsv')}
        </a>
      </form>
      {error && <div className="error-banner" role="alert">{error}</div>}

      {report && (
        <>
          <h2 className="mb-1 mt-0 text-lg font-bold">{t('largeActivity.singleTitle', { amount: naira(report.thresholds.singleTransactionNgn) })}</h2>
          {report.transactions.length === 0 ? (
            <p className="mb-5 mt-2 text-sm text-muted">{t('largeActivity.none')}</p>
          ) : (
            <DataTable
              caption={t('largeActivity.singleTitle', { amount: naira(report.thresholds.singleTransactionNgn) })}
              rows={report.transactions}
              columns={[
                { key: 'when', label: t('largeActivity.when'), render: (r) => new Date(r.createdAt).toLocaleString('en-NG') },
                { key: 'who', label: t('largeActivity.who'), render: (r) => who(r.user) },
                { key: 'type', label: t('largeActivity.type'), render: (r) => t(`largeActivity.types.${r.type}`) },
                { key: 'amount', label: t('largeActivity.amount'), align: 'right', render: (r) => naira(r.amount) },
              ]}
            />
          )}

          <h2 className="mb-1 mt-2 text-lg font-bold">{t('largeActivity.dailyTitle', { amount: naira(report.thresholds.dailyTotalNgn) })}</h2>
          {report.dailyTotals.length === 0 ? (
            <p className="mb-5 mt-2 text-sm text-muted">{t('largeActivity.none')}</p>
          ) : (
            <DataTable
              caption={t('largeActivity.dailyTitle', { amount: naira(report.thresholds.dailyTotalNgn) })}
              rowKey="key"
              rows={report.dailyTotals.map((d) => ({ ...d, key: `${d.day}-${d.user.id}` }))}
              columns={[
                { key: 'day', label: t('largeActivity.day'), render: (r) => r.day },
                { key: 'who', label: t('largeActivity.who'), render: (r) => who(r.user) },
                { key: 'deposits', label: t('largeActivity.types.DEPOSIT'), align: 'right', render: (r) => naira(r.deposits) },
                { key: 'staked', label: t('largeActivity.types.BET_STAKE'), align: 'right', render: (r) => naira(r.staked) },
                { key: 'withdrawals', label: t('largeActivity.types.WITHDRAWAL'), align: 'right', render: (r) => naira(r.withdrawals) },
                { key: 'total', label: t('largeActivity.total'), align: 'right', render: (r) => <strong>{naira(r.total)}</strong> },
              ]}
            />
          )}
          <p className="m-0 text-xs text-muted">{t('largeActivity.settingsNote')}</p>
        </>
      )}
    </AdminLayout>
  );
}
