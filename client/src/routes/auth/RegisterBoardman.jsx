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
import AdultConfirm from '../../components/AdultConfirm';
import PolicyConsent from '../../components/PolicyConsent';
import { usePublicInfo } from '../../lib/usePublicInfo';
import { useFieldErrors } from '../../lib/useFieldErrors';

export default function RegisterBoardman() {
  const { t } = useTranslation('auth');
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [pin, setPin] = useState('');
  const [adult, setAdult] = useState(false);
  const [policies, setPolicies] = useState(false);
  const askConsent = Boolean(usePublicInfo()?.requireConsent);
  const [businessLocation, setBusinessLocation] = useState('');
  const [error, setError] = useState('');
  const fe = useFieldErrors('reg-boardman', error);
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const { refresh } = useAuth();
  const navigate = useNavigate();

  const onSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const res = await api.post('/auth/register/boardman', { fullName, phone, pin, businessLocation, confirmAdult: adult, ...(askConsent ? { acceptPolicies: policies } : {}) });
      setMessage(res.message);
      await refresh();
      setTimeout(() => navigate('/boardman'), 1200);
    } catch (err) {
      setError(err.message);
      fe.setFrom(err);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Page className="flex min-h-dvh flex-col gap-4 pb-8 pt-12">
      <BackLink to="/" />
      <h1 className="m-0 text-[32px] font-extrabold leading-[1.02] tracking-[-0.03em]">{t('registerBoardman.title')}</h1>
      {/* FEAT-068: approval is the surprise for new Boardmen, so the three
          steps are shown before the form instead of a line of fine print. */}
      <p className="m-0 text-[15px] leading-normal text-muted">{t('registerBoardman.notice')}</p>
      <ol aria-label={t('registerBoardman.stepsLabel')} className="m-0 grid list-none grid-cols-3 gap-2 rounded-[18px] bg-ink p-3.5 text-xs leading-snug text-on-ink">
        {['step1', 'step2', 'step3'].map((k, i) => (
          <li key={k} className="flex flex-col gap-1.5">
            <span
              aria-hidden="true"
              className={i === 0
                ? 'flex size-[26px] items-center justify-center rounded-full bg-lime font-bold text-ink'
                : 'flex size-[26px] items-center justify-center rounded-full border-[1.5px] border-on-ink-muted font-bold'}
            >
              {i + 1}
            </span>
            {t(`registerBoardman.${k}`)}
          </li>
        ))}
      </ol>
      {error && <div id={fe.errorId} className="error-banner m-0" role="alert">{error}</div>}
      {message && <div className="success-banner m-0" role="status">{message}</div>}
      <form onSubmit={onSubmit} className="flex flex-col gap-3">
        <div>
          <Label htmlFor="reg-boardman-name">{t('registerBoardman.nameLabel')}</Label>
          <Input id="reg-boardman-name" {...fe.invalid('fullName')} value={fullName} onChange={(e) => setFullName(e.target.value)} autoComplete="name" required />
        </div>
        <div>
          <Label htmlFor="reg-boardman-phone">{t('registerBoardman.phoneLabel')}</Label>
          <Input id="reg-boardman-phone" {...fe.invalid('phone')} value={phone} onChange={(e) => setPhone(e.target.value)} inputMode="tel" autoComplete="tel" required />
        </div>
        <div>
          <Label htmlFor="reg-boardman-pin">{t('registerBoardman.pinLabel')}</Label>
          <PasswordInput id="reg-boardman-pin" inputMode="numeric" pattern="\d{6}" maxLength={6} {...fe.invalid('pin')} value={pin} onChange={(e) => setPin(e.target.value)} autoComplete="new-password" required />
        </div>
        <div>
          <Label htmlFor="reg-boardman-location">{t('registerBoardman.locationLabel')}</Label>
          <Input
            id="reg-boardman-location" {...fe.invalid('businessLocation')}
            value={businessLocation}
            onChange={(e) => setBusinessLocation(e.target.value)}
            placeholder={t('registerBoardman.locationPlaceholder')}
            required
          />
        </div>
        <AdultConfirm id="reg-boardman-adult" {...fe.invalid('confirmAdult')} checked={adult} onChange={setAdult} />
        {askConsent && <PolicyConsent id="reg-boardman-policies" boardman {...fe.invalid('acceptPolicies')} checked={policies} onChange={setPolicies} />}
        <Button variant="primary" className="mb-0 mt-1" disabled={submitting} type="submit">
          {submitting ? t('registerBoardman.submitting') : t('registerBoardman.submit')}
        </Button>
      </form>
      <p className="mb-0 mt-auto text-center text-sm text-muted">
        {t('registerBoardman.alreadyRegistered')} <Link to="/login" className="font-bold text-ink">{t('registerBoardman.login')}</Link>
      </p>
    </Page>
  );
}
