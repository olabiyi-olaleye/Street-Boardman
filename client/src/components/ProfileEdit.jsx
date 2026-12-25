import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { useFieldErrors } from '../lib/useFieldErrors';

// FEAT-109: edit your own name (and a Boardman's business location). The
// name locks once an ID check has matched it; the server enforces that too.
export default function ProfileEdit({ withLocation = false, onClose }) {
  const { t } = useTranslation('common');
  const { user, boardmanProfile, refresh } = useAuth();
  const nameLocked = user?.kycTier && user.kycTier !== 'TIER_0';
  const [fullName, setFullName] = useState(user?.fullName || '');
  const [location, setLocation] = useState(boardmanProfile?.businessLocation || '');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const fe = useFieldErrors('profile-edit', error);
  const firstField = useRef(null);

  useEffect(() => {
    firstField.current?.focus();
  }, []);

  const onSubmit = async (e) => {
    e.preventDefault();
    setError('');
    const body = {};
    if (!nameLocked && fullName.trim() !== user.fullName) body.fullName = fullName;
    if (withLocation && location.trim() !== boardmanProfile?.businessLocation) body.businessLocation = location;
    if (Object.keys(body).length === 0) return onClose(false);
    setSubmitting(true);
    try {
      await api.patch('/users/me', body);
      await refresh();
      onClose(true);
    } catch (err) {
      setError(err.message);
      fe.setFrom(err);
      setSubmitting(false);
    }
  };

  return (
    <section aria-labelledby="profile-edit-title" className="mb-3 rounded-[20px] bg-surface p-4">
      <h2 id="profile-edit-title" className="m-0 mb-3 text-[17px] font-bold">{t('profileEdit.title')}</h2>
      {error && <div id={fe.errorId} className="error-banner" role="alert">{error}</div>}
      <form onSubmit={onSubmit} className="flex flex-col gap-3">
        <div>
          <Label htmlFor="profile-edit-name">{t('profileEdit.fullName')}</Label>
          <Input
            ref={nameLocked ? undefined : firstField}
            id="profile-edit-name"
            {...fe.invalid('fullName', nameLocked ? 'profile-edit-name-locked' : undefined)}
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            autoComplete="name"
            minLength={2}
            maxLength={100}
            readOnly={nameLocked}
            className={nameLocked ? 'bg-sand text-muted' : undefined}
            required
          />
          {nameLocked && <p id="profile-edit-name-locked" className="m-0 mt-1 text-sm text-muted">{t('profileEdit.nameLocked')}</p>}
        </div>
        {withLocation && (
          <div>
            <Label htmlFor="profile-edit-location">{t('profileEdit.location')}</Label>
            <Input
              ref={nameLocked ? firstField : undefined}
              id="profile-edit-location"
              {...fe.invalid('businessLocation')}
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              minLength={2}
              maxLength={100}
              required
            />
          </div>
        )}
        <div className="flex gap-2">
          <Button variant="secondary" className="mb-0" type="button" onClick={() => onClose(false)} disabled={submitting}>
            {t('profileEdit.cancel')}
          </Button>
          <Button variant="primary" className="mb-0" type="submit" disabled={submitting}>
            {submitting ? t('profileEdit.saving') : t('profileEdit.save')}
          </Button>
        </div>
      </form>
    </section>
  );
}
