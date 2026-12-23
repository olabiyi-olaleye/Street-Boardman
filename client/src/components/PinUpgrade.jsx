import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { useFieldErrors } from '../lib/useFieldErrors';

// FEAT-099: accounts made before 6-digit PINs may still have 4. Shown only
// to them (the server flags it at login); an invitation, never a block.
export default function PinUpgrade() {
  const { t } = useTranslation('common');
  const { user, refresh } = useAuth();
  const [currentPin, setCurrentPin] = useState('');
  const [newPin, setNewPin] = useState('');
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const fe = useFieldErrors('pin-upgrade', error);

  if (done) return <div className="success-banner" role="status">{t('pinUpgrade.done')}</div>;
  if (!user?.pinUpgradeSuggested) return null;

  const onSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await api.post('/auth/password', { currentPassword: currentPin, newPassword: newPin });
      setDone(true);
      await refresh();
    } catch (err) {
      setError(err.message);
      fe.setFrom(err);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section aria-labelledby="pin-upgrade-title" className="mb-3 rounded-[20px] bg-surface p-4">
      <h2 id="pin-upgrade-title" className="m-0 text-[17px] font-bold">{t('pinUpgrade.title')}</h2>
      <p className="mb-3 mt-1 text-sm leading-normal text-muted">{t('pinUpgrade.why')}</p>
      {error && <div id={fe.errorId} className="error-banner" role="alert">{error}</div>}
      <form onSubmit={onSubmit} className="flex flex-col gap-3">
        <div>
          <Label htmlFor="pin-upgrade-current">{t('pinUpgrade.current')}</Label>
          <Input id="pin-upgrade-current" {...fe.invalid('currentPassword')} type="password" inputMode="numeric" autoComplete="current-password" value={currentPin} onChange={(e) => setCurrentPin(e.target.value)} required />
        </div>
        <div>
          <Label htmlFor="pin-upgrade-new">{t('pinUpgrade.new')}</Label>
          <Input id="pin-upgrade-new" {...fe.invalid('newPassword')} type="password" inputMode="numeric" autoComplete="new-password" pattern="\d{6}" maxLength={6} value={newPin} onChange={(e) => setNewPin(e.target.value)} required />
        </div>
        <Button variant="primary" className="mb-0" type="submit" disabled={submitting}>
          {submitting ? t('pinUpgrade.saving') : t('pinUpgrade.save')}
        </Button>
      </form>
    </section>
  );
}
