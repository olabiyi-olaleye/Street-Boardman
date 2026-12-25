import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { naira } from '../lib/money';
import { Button } from './ui/button';
import { Input, PasswordInput } from './ui/input';
import { Label } from './ui/label';
import { StatusBadge } from './ui/status-badge';
import { useFieldErrors } from '../lib/useFieldErrors';

// FEAT-077: one withdraw screen for Betters and Boardmen (they were copies).
// The server refuses withdrawals until the ID is verified, so an unverified
// user sees that step first instead of filling the form and hitting a 403.
// The user's own requests are listed below so "where is my money?" has an
// answer without asking the Boardman or admin.
export default function WithdrawForm({ profilePath }) {
  const { t } = useTranslation('common');
  const { user } = useAuth();
  const [balance, setBalance] = useState(null);
  const [withdrawals, setWithdrawals] = useState(null);
  const [amount, setAmount] = useState('');
  const [bankName, setBankName] = useState('');
  const [accountNumber, setAccountNumber] = useState('');
  const [accountName, setAccountName] = useState('');
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');
  const fe = useFieldErrors('withdraw', error);
  const [success, setSuccess] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const verified = user?.kycTier && user.kycTier !== 'TIER_0';

  const load = useCallback(() => {
    api.get('/wallet/me').then((d) => setBalance(d.wallet?.balance)).catch(() => {});
    api.get('/withdrawals/me').then((d) => setWithdrawals(d.withdrawals)).catch(() => setWithdrawals([]));
  }, []);
  useEffect(() => { load(); }, [load]);

  const onSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setSubmitting(true);
    try {
      await api.post('/withdrawals', {
        amount: Number(amount),
        pin,
        destination: { bankName, accountNumber, accountName },
      });
      setSuccess(t('withdrawals.requested'));
      setAmount('');
      load();
    } catch (err) {
      setError(err.message);
      fe.setFrom(err);
    } finally {
      setPin('');
      setSubmitting(false);
    }
  };

  return (
    <>
      {error && <div id={fe.errorId} className="error-banner" role="alert">{error}</div>}
      {success && <div className="success-banner" role="status">{success}</div>}
      <p className="mb-4 mt-0 text-sm text-muted">
        {t('withdrawals.available')} <strong className="font-display text-lg text-ink tabular-nums">{naira(balance)}</strong>
      </p>

      {verified ? (
        <form onSubmit={onSubmit} className="mb-6">
          <div className="mb-4">
            <Label htmlFor="withdraw-amount">{t('withdrawals.amountLabel')}</Label>
            <Input id="withdraw-amount" {...fe.invalid('amount')} type="number" min="1" inputMode="numeric" className="font-display text-[28px] font-extrabold" value={amount} onChange={(e) => setAmount(e.target.value)} required />
          </div>
          {/* FEAT-069: the three bank fields read as one destination. */}
          <fieldset className="mb-4 rounded-[20px] border-0 bg-surface p-4">
            <legend className="float-left mb-3 text-[13px] font-bold">{t('withdrawals.destination')}</legend>
            <div className="clear-both mb-3">
              <Label htmlFor="withdraw-bank-name">{t('withdrawals.bankNameLabel')}</Label>
              <Input id="withdraw-bank-name" {...fe.invalid('destination.bankName')} autoComplete="off" value={bankName} onChange={(e) => setBankName(e.target.value)} required />
            </div>
            <div className="mb-3">
              <Label htmlFor="withdraw-account-number">{t('withdrawals.accountNumberLabel')}</Label>
              <Input id="withdraw-account-number" {...fe.invalid('destination.accountNumber')} inputMode="numeric" autoComplete="off" value={accountNumber} onChange={(e) => setAccountNumber(e.target.value)} required />
            </div>
            <div>
              <Label htmlFor="withdraw-account-name">{t('withdrawals.accountNameLabel')}</Label>
              <Input id="withdraw-account-name" {...fe.invalid('destination.accountName')} autoComplete="off" value={accountName} onChange={(e) => setAccountName(e.target.value)} required />
            </div>
          </fieldset>
          <div className="mb-4">
            <Label htmlFor="withdraw-pin">{t('withdrawals.pinLabel')}</Label>
            <PasswordInput id="withdraw-pin" inputMode="numeric" autoComplete="current-password" value={pin} onChange={(e) => setPin(e.target.value)} {...fe.invalid('pin', 'withdraw-pin-hint')} required />
            <p id="withdraw-pin-hint" className="mb-0 mt-1.5 text-xs leading-snug text-muted">{t('withdrawals.pinHint')}</p>
          </div>
          <Button variant="money" type="submit" disabled={submitting}>
            {submitting ? t('withdrawals.requesting') : t('withdrawals.submit')}
          </Button>
        </form>
      ) : (
        <section aria-labelledby="withdraw-verify-title" className="mb-6 rounded-[20px] bg-ink p-4 text-on-ink">
          <h2 id="withdraw-verify-title" className="mb-1 mt-0 text-[17px] font-bold">{t('withdrawals.verifyFirstTitle')}</h2>
          <p className="mb-3 mt-0 text-sm leading-normal text-on-ink-muted">{t('withdrawals.verifyFirstText')}</p>
          <Button asChild variant="money" size="sm">
            <Link to={`${profilePath}#verify-id`}>{t('withdrawals.verifyFirstAction')}</Link>
          </Button>
        </section>
      )}

      <section aria-labelledby="withdraw-history-title">
        <h2 id="withdraw-history-title" className="mb-2 mt-0 text-[17px] font-bold">{t('withdrawals.historyTitle')}</h2>
        {withdrawals?.length === 0 && <p className="m-0 text-sm text-muted">{t('withdrawals.historyEmpty')}</p>}
        {withdrawals?.length > 0 && (
          <ul className="m-0 list-none rounded-[20px] bg-surface p-0 px-4">
            {withdrawals.map((w) => (
              <li key={w.id} className="flex items-center justify-between gap-3 border-b border-line py-3 last:border-b-0">
                <div className="min-w-0">
                  <p className="m-0 font-display text-base font-extrabold tabular-nums">{naira(w.amount)}</p>
                  <p className="m-0 truncate text-xs text-muted">
                    {w.destination?.bankName} · {new Date(w.requestedAt).toLocaleDateString()}
                  </p>
                </div>
                <StatusBadge kind="withdrawal" status={w.status} />
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
