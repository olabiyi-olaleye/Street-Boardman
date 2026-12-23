import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { api } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import AdminLayout from '../../components/AdminLayout';
import { naira } from '../../lib/money';
import { cn } from '../../lib/utils';
import { Badge } from '../../components/ui/badge';
import { Button } from '../../components/ui/button';
import { Input, Textarea } from '../../components/ui/input';
import { Label } from '../../components/ui/label';

const FILTERS = ['PENDING', ''];
const VARIANT = { PENDING: 'pending', APPROVED: 'done', REJECTED: 'closed' };

// FEAT-083: manual balance corrections (TASK-031) are maker-checker: one
// admin proposes, a different admin approves, and only then does money
// move, through the ledger. A proposal starts from a user's row on the
// Users page, which links here with ?user=&name=. The approve button is
// hidden on your own proposals, since the server refuses those anyway.
export default function Adjustments() {
  const { t } = useTranslation('admin');
  const { user: me } = useAuth();
  const [params, setParams] = useSearchParams();
  const target = params.get('user') ? { id: params.get('user'), name: params.get('name') || '' } : null;
  const [status, setStatus] = useState('PENDING');
  const [data, setData] = useState(null);
  const [direction, setDirection] = useState('credit');
  const [amount, setAmount] = useState('');
  const [reason, setReason] = useState('');
  const [notes, setNotes] = useState({});
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const load = useCallback(() => {
    api.get(`/admin/adjustments${status ? `?status=${status}` : ''}`).then(setData).catch((err) => setError(err.message));
  }, [status]);
  useEffect(() => { load(); }, [load]);

  const run = async (fn, success) => {
    setError('');
    setMessage('');
    try {
      await fn();
      setMessage(success);
      await load();
      return true;
    } catch (err) {
      setError(err.message);
      return false;
    }
  };

  const propose = async (e) => {
    e.preventDefault();
    const signed = direction === 'debit' ? -Number(amount) : Number(amount);
    const ok = await run(() => api.post('/admin/adjustments', { userId: target.id, amount: signed, reason: reason.trim() }), t('adjustments.proposed'));
    if (ok) {
      setAmount('');
      setReason('');
      setParams({});
    }
  };

  const review = (id, action) => {
    const note = (notes[id] ?? '').trim();
    return run(() => api.patch(`/admin/adjustments/${id}/${action}`, note ? { note } : {}), t(`adjustments.${action}d`));
  };

  const items = data?.adjustments ?? [];

  return (
    <AdminLayout title={t('adjustments.title')}>
      {error && <div className="error-banner" role="alert">{error}</div>}
      {message && <div className="success-banner" role="status">{message}</div>}

      {target ? (
        <form onSubmit={propose} aria-labelledby="propose-title" className="mb-5 max-w-xl rounded-[20px] bg-surface p-5">
          <h2 id="propose-title" className="mb-1 mt-0 text-lg font-bold">{t('adjustments.proposeTitle', { name: target.name })}</h2>
          <p className="mb-3 mt-0 text-sm text-muted">{t('adjustments.proposeText')}</p>
          <fieldset className="m-0 mb-3 border-0 p-0">
            <legend className="mb-2 p-0 text-[13px] font-bold">{t('adjustments.direction')}</legend>
            <div className="flex gap-2">
              {['credit', 'debit'].map((d) => (
                <label key={d} className="flex h-11 flex-1 cursor-pointer items-center justify-center rounded-[14px] border-[1.5px] border-border text-sm font-semibold has-[:checked]:border-ink has-[:checked]:bg-ink has-[:checked]:text-on-ink has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ink/30">
                  <input type="radio" name="direction" value={d} checked={direction === d} onChange={() => setDirection(d)} className="sr-only" />
                  {t(`adjustments.${d}`)}
                </label>
              ))}
            </div>
          </fieldset>
          <div className="mb-3">
            <Label htmlFor="adj-amount">{t('adjustments.amount')}</Label>
            <Input id="adj-amount" type="number" min="1" step="0.01" inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} required />
          </div>
          <div className="mb-3">
            <Label htmlFor="adj-reason">{t('adjustments.reason')}</Label>
            <Textarea id="adj-reason" rows={2} maxLength={500} className="resize-none" value={reason} onChange={(e) => setReason(e.target.value)} aria-describedby="adj-reason-hint" required />
            <p id="adj-reason-hint" className="mb-0 mt-1.5 text-xs text-muted">{t('adjustments.reasonHint')}</p>
          </div>
          <div className="flex gap-2.5">
            <Button variant="primary" type="submit" className="mb-0 w-auto" disabled={!amount || reason.trim().length < 10}>{t('adjustments.propose')}</Button>
            <Button variant="secondary" type="button" className="mb-0 w-auto" onClick={() => setParams({})}>{t('adjustments.cancel')}</Button>
          </div>
        </form>
      ) : (
        <p className="mb-4 mt-0 text-sm text-muted">{t('adjustments.howTo')}</p>
      )}

      <div role="group" aria-label={t('adjustments.filterLabel')} className="mb-4 inline-flex gap-1 rounded-[14px] bg-surface p-1">
        {FILTERS.map((f) => (
          <button key={f || 'all'} type="button" aria-pressed={status === f} onClick={() => setStatus(f)}
            className={cn('h-10 cursor-pointer rounded-[10px] border-none px-3.5 text-sm font-semibold', status === f ? 'bg-ink text-on-ink' : 'bg-transparent text-muted hover:text-ink')}>
            {t(`adjustments.filter.${f || 'ALL'}`)}
          </button>
        ))}
      </div>
      {data && items.length === 0 && <p className="text-sm text-muted">{t('adjustments.none')}</p>}
      <div className="grid gap-3 lg:grid-cols-2">
        {items.map((a) => {
          const mine = a.requestedBy?.id === me?.id;
          const note = notes[a.id] ?? '';
          return (
            <article key={a.id} data-testid="adjustment-card" className="flex flex-col gap-3 rounded-[20px] bg-surface p-5">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className={cn('m-0 font-display text-[26px] font-extrabold leading-none tabular-nums', Number(a.amount) < 0 && 'text-risk')}>
                    {Number(a.amount) < 0 ? `−${naira(-Number(a.amount))}` : `+${naira(a.amount)}`}
                  </p>
                  <p className="mb-0 mt-1.5 text-[13px] text-muted">{a.wallet?.user?.fullName} · {a.wallet?.user?.phone}</p>
                </div>
                <Badge variant={VARIANT[a.status] ?? 'closed'}>{t(`adjustments.status.${a.status}`)}</Badge>
              </div>
              <blockquote className="m-0 rounded-[14px] bg-cream px-4 py-3 text-sm leading-normal">{a.reason}</blockquote>
              <p className="m-0 text-xs text-muted">{t('adjustments.by', { name: a.requestedBy?.fullName, date: new Date(a.createdAt).toLocaleString() })}</p>
              {a.status === 'PENDING' && (mine ? (
                <p className="m-0 text-xs font-semibold">{t('adjustments.needsOther')}</p>
              ) : (
                <div className="flex flex-col gap-2">
                  <Label htmlFor={`note-${a.id}`}>{t('adjustments.note')}</Label>
                  <Input id={`note-${a.id}`} maxLength={500} value={note} onChange={(e) => setNotes((n) => ({ ...n, [a.id]: e.target.value }))} />
                  <div className="grid grid-cols-2 gap-2.5">
                    <Button variant="primary" className="mb-0" onClick={() => review(a.id, 'approve')}>{t('adjustments.approve')}</Button>
                    <Button variant="destructive" className="mb-0" disabled={note.trim().length < 5} onClick={() => review(a.id, 'reject')}>{t('adjustments.reject')}</Button>
                  </div>
                  <p className="m-0 text-xs text-muted">{t('adjustments.rejectHint')}</p>
                </div>
              ))}
            </article>
          );
        })}
      </div>
    </AdminLayout>
  );
}
