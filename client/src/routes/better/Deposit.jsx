import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { api } from '../../api/client';
import TopBar from '../../components/TopBar';
import BottomNav from '../../components/BottomNav';
import { Button } from '../../components/ui/button';
import { cn } from '../../lib/utils';
import { naira } from '../../lib/money';
import { Input } from '../../components/ui/input';
import { Label } from '../../components/ui/label';
import { Page } from '../../components/ui/page';
import { useFieldErrors } from '../../lib/useFieldErrors';

const QUICK_AMOUNTS = [1000, 5000, 10000, 20000];

export default function Deposit() {
  const { t } = useTranslation('better');
  const [amount, setAmount] = useState('');
  const [error, setError] = useState('');
  const fe = useFieldErrors('deposit', error);
  const [success, setSuccess] = useState('');
  const [needsId, setNeedsId] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const navigate = useNavigate();

  const onSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setNeedsId(false);
    setSubmitting(true);
    try {
      await api.post('/deposits/demo', { amount: Number(amount) });
      setSuccess(t('deposit.added', { amount: Number(amount).toLocaleString() }));
      setTimeout(() => navigate('/better/wallet'), 1000);
    } catch (err) {
      setError(err.message);
      fe.setFrom(err);
      setNeedsId(err.code === 'KYC_REQUIRED');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <TopBar title={t('deposit.title')} back="/better/wallet" />
      <Page>
        {/* FEAT-069: dashed, not a solid card — it's a caveat, not content. */}
        <div className="mb-4 rounded-[18px] border-[1.5px] border-dashed border-border px-4 py-3">
          <strong className="text-[11px] tracking-[0.1em]">{t('deposit.demoMode')}</strong>
          <p className="mb-0 mt-1 text-[13px] leading-snug text-muted">{t('deposit.demoHint')}</p>
        </div>
        {error && <div id={fe.errorId} className="error-banner" role="alert">{error}</div>}
        {/* FEAT-097: past the unverified total, the way on is the ID check. */}
        {needsId && (
          <Button asChild variant="secondary" className="mb-4">
            <Link to="/better/profile#verify-id">{t('deposit.verifyId')}</Link>
          </Button>
        )}
        {success && <div className="success-banner" role="status">{success}</div>}
        <form onSubmit={onSubmit}>
          <div className="mb-4">
            <Label htmlFor="deposit-amount">{t('deposit.amountLabel')}</Label>
            <Input id="deposit-amount" {...fe.invalid('amount')} type="number" min="1" inputMode="numeric" value={amount} onChange={(e) => setAmount(e.target.value)} className="font-display text-[28px] font-extrabold" required />
          </div>
          <div className="mb-5 grid grid-cols-4 gap-2">
            {QUICK_AMOUNTS.map((n) => (
              <button
                key={n}
                type="button"
                aria-pressed={Number(amount) === n}
                onClick={() => setAmount(String(n))}
                className={cn(
                  'h-11 cursor-pointer rounded-xl border-[1.5px] bg-surface text-sm font-semibold tabular-nums text-ink focus-visible:outline-2 focus-visible:outline-ink',
                  Number(amount) === n ? 'border-ink' : 'border-line'
                )}
              >
                {naira(n)}
              </button>
            ))}
          </div>
          <Button variant="money" type="submit" disabled={submitting}>
            {submitting ? t('deposit.processing') : t('deposit.submit')}
          </Button>
        </form>
      </Page>
      <BottomNav role="BETTER" />
    </>
  );
}
