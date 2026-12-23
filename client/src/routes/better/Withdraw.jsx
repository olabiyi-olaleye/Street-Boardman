import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { api } from '../../api/client';
import TopBar from '../../components/TopBar';
import BottomNav from '../../components/BottomNav';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { Label } from '../../components/ui/label';
import { Page } from '../../components/ui/page';

export default function Withdraw() {
  const { t } = useTranslation('better');
  const [amount, setAmount] = useState('');
  const [bankName, setBankName] = useState('');
  const [accountNumber, setAccountNumber] = useState('');
  const [accountName, setAccountName] = useState('');
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const navigate = useNavigate();

  const onSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await api.post('/withdrawals', {
        amount: Number(amount),
        pin,
        destination: { bankName, accountNumber, accountName },
      });
      setSuccess(t('withdraw.requested'));
      setTimeout(() => navigate('/better/wallet'), 1200);
    } catch (err) {
      setError(err.message);
      setPin('');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <TopBar title={t('withdraw.title')} back="/better/wallet" />
      <Page>
        {error && <div className="error-banner" role="alert">{error}</div>}
        {success && <div className="success-banner" role="status">{success}</div>}
        <form onSubmit={onSubmit}>
          <div className="mb-4">
            <Label htmlFor="withdraw-amount">{t('withdraw.amountLabel')}</Label>
            <Input id="withdraw-amount" type="number" min="1" inputMode="numeric" className="font-display text-[28px] font-extrabold" value={amount} onChange={(e) => setAmount(e.target.value)} required />
          </div>
          {/* FEAT-069: the three bank fields read as one destination. */}
          <fieldset className="mb-4 rounded-[20px] border-0 bg-surface p-4">
            <legend className="float-left mb-3 text-[13px] font-bold">{t('withdraw.destination')}</legend>
            <div className="clear-both mb-3">
              <Label htmlFor="withdraw-bank-name">{t('withdraw.bankNameLabel')}</Label>
              <Input id="withdraw-bank-name" value={bankName} onChange={(e) => setBankName(e.target.value)} required />
            </div>
            <div className="mb-3">
              <Label htmlFor="withdraw-account-number">{t('withdraw.accountNumberLabel')}</Label>
              <Input id="withdraw-account-number" inputMode="numeric" value={accountNumber} onChange={(e) => setAccountNumber(e.target.value)} required />
            </div>
            <div>
              <Label htmlFor="withdraw-account-name">{t('withdraw.accountNameLabel')}</Label>
              <Input id="withdraw-account-name" value={accountName} onChange={(e) => setAccountName(e.target.value)} required />
            </div>
          </fieldset>
          <div className="mb-4">
            <Label htmlFor="withdraw-pin">{t('withdraw.pinLabel')}</Label>
            <Input id="withdraw-pin" type="password" inputMode="numeric" autoComplete="current-password" value={pin} onChange={(e) => setPin(e.target.value)} aria-describedby="withdraw-pin-hint" required />
            <p id="withdraw-pin-hint" className="mb-0 mt-1.5 text-xs leading-snug text-muted">{t('withdraw.pinHint')}</p>
          </div>
          <Button variant="money" type="submit" disabled={submitting}>
            {submitting ? t('withdraw.requesting') : t('withdraw.submit')}
          </Button>
        </form>
      </Page>
      <BottomNav role="BETTER" />
    </>
  );
}
