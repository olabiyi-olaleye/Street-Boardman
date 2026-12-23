import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { api } from '../../api/client';
import AdminLayout from '../../components/AdminLayout';
import { naira } from '../../lib/money';
import { cn } from '../../lib/utils';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { Label } from '../../components/ui/label';
import { StatusBadge } from '../../components/ui/status-badge';

const FILTERS = ['PENDING', ''];

// FEAT-077: the server has had approve/reject since TASK-002, but no screen,
// so a requested withdrawal just sat there holding the user's money. Each
// request is a decision card with the bank details the admin checks before
// paying. Rejecting needs a reason, kept as the ledger note on the refund.
export default function Withdrawals() {
  const { t } = useTranslation('admin');
  const [status, setStatus] = useState('PENDING');
  const [data, setData] = useState(null);
  const [reasons, setReasons] = useState({});
  const [busy, setBusy] = useState(null);
  const [error, setError] = useState('');

  const load = useCallback(() => {
    const query = status ? `?status=${status}` : '';
    return api.get(`/admin/withdrawals${query}`).then(setData).catch((err) => setError(err.message));
  }, [status]);
  useEffect(() => { load(); }, [load]);

  const act = async (id, action, body) => {
    setError('');
    setBusy(id);
    try {
      await api.patch(`/admin/withdrawals/${id}/${action}`, body);
      await load();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(null);
    }
  };

  const withdrawals = data?.withdrawals ?? [];

  return (
    <AdminLayout title={t('withdrawals.title')}>
      <div role="group" aria-label={t('withdrawals.filterLabel')} className="mb-4 inline-flex gap-1 rounded-[14px] bg-surface p-1">
        {FILTERS.map((f) => (
          <button
            key={f || 'all'}
            type="button"
            aria-pressed={status === f}
            onClick={() => setStatus(f)}
            className={cn('h-10 cursor-pointer rounded-[10px] border-none px-3.5 text-sm font-semibold', status === f ? 'bg-ink text-on-ink' : 'bg-transparent text-muted hover:text-ink')}
          >
            {t(`withdrawals.filter.${f || 'ALL'}`)}
          </button>
        ))}
      </div>
      {error && <div className="error-banner" role="alert">{error}</div>}
      {data && withdrawals.length === 0 && (
        <p className="text-sm text-muted">{status ? t('withdrawals.noneWaiting') : t('withdrawals.none')}</p>
      )}
      <div className="grid gap-3 lg:grid-cols-2">
        {withdrawals.map((w) => {
          const pending = w.status === 'PENDING';
          const reason = reasons[w.id] ?? '';
          return (
            <article key={w.id} data-testid="withdrawal-card" className={cn('flex flex-col gap-3 rounded-[20px] bg-surface p-5', pending && 'border-[1.5px] border-[#b7791f]')}>
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="m-0 font-display text-[28px] font-extrabold leading-none tabular-nums">{naira(w.amount)}</p>
                  <p className="mb-0 mt-1.5 text-[13px] text-muted">
                    {w.user?.fullName} · <span className="tabular-nums">{w.user?.phone}</span> · {new Date(w.requestedAt).toLocaleString()}
                  </p>
                </div>
                <StatusBadge kind="withdrawal" status={w.status} />
              </div>
              <dl className="m-0 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 rounded-[14px] bg-cream px-4 py-3 text-sm">
                <dt className="text-muted">{t('withdrawals.bank')}</dt>
                <dd className="m-0 font-semibold">{w.destination?.bankName}</dd>
                <dt className="text-muted">{t('withdrawals.accountNumber')}</dt>
                <dd className="m-0 font-semibold tabular-nums">{w.destination?.accountNumber}</dd>
                <dt className="text-muted">{t('withdrawals.accountName')}</dt>
                <dd className="m-0 font-semibold">{w.destination?.accountName}</dd>
              </dl>
              {w.failureReason && <p className="m-0 text-[13px] text-risk">{w.failureReason}</p>}
              {pending && (
                <div className="grid gap-2.5">
                  <div>
                    <Button variant="primary" className="mb-1.5" disabled={busy === w.id} onClick={() => act(w.id, 'process')}>
                      {t('withdrawals.pay')}
                    </Button>
                    <p className="m-0 text-xs leading-snug text-muted">{t('withdrawals.payHint')}</p>
                  </div>
                  <form
                    onSubmit={(e) => { e.preventDefault(); act(w.id, 'reject', { reason: reason.trim() }); }}
                    className="flex flex-col gap-1.5"
                  >
                    <Label htmlFor={`reject-${w.id}`}>{t('withdrawals.reasonLabel')}</Label>
                    <Input
                      id={`reject-${w.id}`}
                      value={reason}
                      maxLength={500}
                      placeholder={t('withdrawals.reasonPlaceholder')}
                      onChange={(e) => setReasons((r) => ({ ...r, [w.id]: e.target.value }))}
                    />
                    <Button variant="destructive" type="submit" disabled={busy === w.id || reason.trim().length < 5}>
                      {t('withdrawals.reject')}
                    </Button>
                    <p className="m-0 text-xs leading-snug text-muted">{t('withdrawals.rejectHint')}</p>
                  </form>
                </div>
              )}
            </article>
          );
        })}
      </div>
    </AdminLayout>
  );
}
