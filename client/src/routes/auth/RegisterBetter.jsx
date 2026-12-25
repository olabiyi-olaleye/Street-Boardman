import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { api } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import { Button } from '../../components/ui/button';
import { Input, PasswordInput } from '../../components/ui/input';
import { Label } from '../../components/ui/label';
import { Page } from '../../components/ui/page';
import { BackLink } from '../../components/AuthFrame';
import { Icon } from '../../components/icons';
import AdultConfirm from '../../components/AdultConfirm';
import PolicyConsent from '../../components/PolicyConsent';
import { usePublicInfo } from '../../lib/usePublicInfo';
import { useFieldErrors } from '../../lib/useFieldErrors';

export default function RegisterBetter() {
  const { t } = useTranslation('auth');
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [pin, setPin] = useState('');
  const [adult, setAdult] = useState(false);
  const [policies, setPolicies] = useState(false);
  const askConsent = Boolean(usePublicInfo()?.requireConsent);
  const [error, setError] = useState('');
  const fe = useFieldErrors('reg-better', error);
  const [submitting, setSubmitting] = useState(false);
  const { refresh } = useAuth();
  const navigate = useNavigate();

  const onSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await api.post('/auth/register/better', { fullName, phone, pin, confirmAdult: adult, ...(askConsent ? { acceptPolicies: policies } : {}) });
      await refresh();
      navigate('/better');
    } catch (err) {
      setError(err.message);
      fe.setFrom(err);
    } finally {
      setSubmitting(false);
    }
  };

  // FEAT-068: the two trust promises sit under the form because they are
  // what a first-time Better is weighing up while deciding to register.
  return (
    <Page className="flex min-h-dvh flex-col gap-4 pb-8 pt-12">
      <BackLink to="/" />
      <div className="flex flex-col gap-2">
        <h1 className="m-0 text-[32px] font-extrabold leading-[1.02] tracking-[-0.03em]">{t('registerBetter.title')}</h1>
        <p className="m-0 text-[15px] leading-normal text-muted">{t('registerBetter.intro')}</p>
      </div>
      {error && <div id={fe.errorId} className="error-banner m-0" role="alert">{error}</div>}
      <form onSubmit={onSubmit} className="flex flex-col gap-3.5">
        <div>
          <Label htmlFor="reg-better-name">{t('registerBetter.nameLabel')}</Label>
          <Input id="reg-better-name" {...fe.invalid('fullName')} value={fullName} onChange={(e) => setFullName(e.target.value)} autoComplete="name" required />
        </div>
        <div>
          <Label htmlFor="reg-better-phone">{t('registerBetter.phoneLabel')}</Label>
          <Input id="reg-better-phone" {...fe.invalid('phone')} value={phone} onChange={(e) => setPhone(e.target.value)} inputMode="tel" autoComplete="tel" required />
        </div>
        <div>
          <Label htmlFor="reg-better-pin">{t('registerBetter.pinLabel')}</Label>
          <PasswordInput id="reg-better-pin" inputMode="numeric" pattern="\d{6}" maxLength={6} value={pin} onChange={(e) => setPin(e.target.value)} autoComplete="new-password" {...fe.invalid('pin', 'reg-better-pin-hint')} required />
          <p id="reg-better-pin-hint" className="mb-0 mt-1.5 text-xs text-muted">{t('registerBetter.pinHint')}</p>
        </div>
        <AdultConfirm id="reg-better-adult" {...fe.invalid('confirmAdult')} checked={adult} onChange={setAdult} />
        {askConsent && <PolicyConsent id="reg-better-policies" {...fe.invalid('acceptPolicies')} checked={policies} onChange={setPolicies} />}
        <Button variant="primary" className="mb-0 mt-1" disabled={submitting} type="submit">
          {submitting ? t('registerBetter.submitting') : t('registerBetter.submit')}
        </Button>
      </form>
      <ul className="m-0 flex list-none flex-col gap-2.5 rounded-[18px] bg-surface p-4 text-[13px] leading-snug">
        {['trustHeld', 'trustDispute'].map((k) => (
          <li key={k} className="flex gap-2.5">
            <Icon name="check" size={18} strokeWidth={2.6} className="shrink-0 text-won" />
            {t(`registerBetter.${k}`)}
          </li>
        ))}
      </ul>
      <p className="mb-0 mt-auto text-center text-sm text-muted">
        {t('registerBetter.alreadyRegistered')} <Link to="/login" className="font-bold text-ink">{t('registerBetter.login')}</Link>
      </p>
    </Page>
  );
}
