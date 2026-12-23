import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Trans, useTranslation } from 'react-i18next';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { usePublicInfo } from '../lib/usePublicInfo';
import { Button } from './ui/button';

// Accept-again banner (FEAT-102). Once REQUIRE_POLICY_CONSENT is on, bets
// and deposits refuse users who have not accepted the current terms and
// privacy notice (requireConsent). Without this, switching the flag on
// would leave everyone signed up before it with no way to accept.
export default function ConsentBanner() {
  const { t } = useTranslation('common');
  const { user, consentRequired, refresh } = useAuth();
  const info = usePublicInfo();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  if (!info?.requireConsent || !consentRequired || !user || user.role === 'ADMIN') return null;

  const accept = async () => {
    setSaving(true);
    setError('');
    try {
      await api.post('/users/me/consent', info.policyVersions);
      await refresh();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <section aria-labelledby="consent-banner-title" className="sticky top-0 z-40 flex flex-col gap-2 bg-lime px-4 py-3 text-ink shadow-md">
      <h2 id="consent-banner-title" className="m-0 text-base font-bold">{t('consent.title')}</h2>
      <p className="m-0 text-sm leading-snug">
        <Trans
          t={t}
          i18nKey={user.role === 'BOARDMAN' ? 'consent.bodyBoardman' : 'consent.body'}
          components={{
            terms: <Link to="/legal/terms" className="font-semibold text-ink" />,
            agreement: <Link to="/legal/boardman-agreement" className="font-semibold text-ink" />,
            privacy: <Link to="/legal/privacy" className="font-semibold text-ink" />,
          }}
        />
      </p>
      {error && <p className="m-0 text-sm font-semibold" role="alert">{error}</p>}
      <Button variant="primary" className="mb-0 w-auto self-start px-6" disabled={saving} onClick={accept}>
        {saving ? t('consent.accepting') : t('consent.accept')}
      </Button>
    </section>
  );
}
