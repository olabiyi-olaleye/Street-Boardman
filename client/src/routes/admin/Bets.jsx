import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { api } from '../../api/client';
import AdminLayout from '../../components/AdminLayout';
import { DataTable } from '../../components/AdminKit';
import { naira } from '../../lib/money';
import { cn } from '../../lib/utils';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { StatusBadge } from '../../components/ui/status-badge';

const STATUSES = ['', 'OPEN', 'WON', 'LOST', 'REFUNDED'];

// FEAT-082: a Better who says "my bet is missing" could only be checked in
// the database. Search by the bet code on their ticket, or filter by status;
// the CSV link exports the same filter.
export default function Bets() {
  const { t } = useTranslation('admin');
  const [status, setStatus] = useState('');
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  const params = new URLSearchParams();
  if (status) params.set('status', status);
  if (query) params.set('q', query);
  const qs = params.toString();

  useEffect(() => {
    api.get(`/admin/bets${qs ? `?${qs}` : ''}`).then(setData).catch((err) => setError(err.message));
  }, [qs]);

  return (
    <AdminLayout title={t('bets.title')}>
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <div role="group" aria-label={t('bets.filterLabel')} className="inline-flex flex-wrap gap-1 rounded-[14px] bg-surface p-1">
          {STATUSES.map((s) => (
            <button
              key={s || 'all'}
              type="button"
              aria-pressed={status === s}
              onClick={() => setStatus(s)}
              className={cn('h-10 cursor-pointer rounded-[10px] border-none px-3.5 text-sm font-semibold', status === s ? 'bg-ink text-on-ink' : 'bg-transparent text-muted hover:text-ink')}
            >
              {s ? t(`status.bet.${s}`, { ns: 'common' }) : t('bets.all')}
            </button>
          ))}
        </div>
        <form role="search" className="flex flex-1 gap-2" onSubmit={(e) => { e.preventDefault(); setQuery(search.trim()); }}>
          <label htmlFor="bets-search" className="sr-only">{t('bets.search')}</label>
          <Input id="bets-search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder={t('bets.searchPlaceholder')} className="min-w-0 py-2.5" />
          <Button variant="primary" size="sm" type="submit">{t('bets.searchButton')}</Button>
        </form>
      </div>
      {error && <div className="error-banner" role="alert">{error}</div>}
      {data && (
        <div className="mb-3 flex items-center justify-between gap-3">
          <p className="m-0 text-sm text-muted">{t('bets.count', { count: data.page.total })}</p>
          <Button asChild variant="secondary" size="sm">
            <a href={`/api/admin/bets?${new URLSearchParams({ ...Object.fromEntries(params), format: 'csv' })}`}>{t('bets.csv')}</a>
          </Button>
        </div>
      )}
      {data?.bets.length === 0 && <p className="text-sm text-muted">{t('bets.none')}</p>}
      {data?.bets.length > 0 && (
        <DataTable
          caption={t('bets.title')}
          rows={data.bets}
          columns={[
            { key: 'betCode', label: t('bets.code'), render: (b) => <strong className="font-mono">{b.betCode}</strong> },
            { key: 'better', label: t('cols.name'), render: (b) => `${b.better?.fullName ?? ''} · ${b.better?.phone ?? ''}` },
            { key: 'competition', label: t('bets.competition'), render: (b) => `${b.betOption?.competition?.title ?? ''} · ${b.betOption?.label ?? ''}` },
            { key: 'stake', label: t('bets.stake'), align: 'right', render: (b) => naira(b.stake) },
            { key: 'status', label: t('cols.status'), render: (b) => <StatusBadge kind="bet" status={b.status} /> },
            { key: 'placedAt', label: t('bets.placed'), render: (b) => new Date(b.placedAt).toLocaleString() },
          ]}
        />
      )}
    </AdminLayout>
  );
}
