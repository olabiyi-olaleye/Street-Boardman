import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { api } from '../../api/client';
import { Button } from '../../components/ui/button';
import { Input, PasswordInput } from '../../components/ui/input';
import { Label } from '../../components/ui/label';
import { InkScreen, onInkField } from '../../components/AuthFrame';
import { useFieldErrors } from '../../lib/useFieldErrors';

const card = 'flex flex-col gap-4 rounded-[28px] border border-on-ink/20 bg-on-ink/10 px-[22px] py-6 shadow-[0_30px_60px_rgba(0,0,0,.35)] backdrop-blur-xl';

// Forgot PIN (FEAT-100): a code to the account's phone, then a new 6-digit
// PIN. The server answers the same for any number, so the screen never
// says whether an account exists.
export default function ForgotPin() {
  const { t } = useTranslation('auth');
  const [step, setStep] = useState('phone');
  const [phone, setPhone] = useState('');
  const [code, setCode] = useState('');
  const [newPin, setNewPin] = useState('');
  const [demoMode, setDemoMode] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const fe = useFieldErrors('forgot-pin', error);

  const run = (fn) => async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await fn();
    } catch (err) {
      setError(err.message);
      fe.setFrom(err);
    } finally {
      setSubmitting(false);
    }
  };

  const onRequest = run(async () => {
    const res = await api.post('/auth/pin-reset/request', { phone });
    setDemoMode(Boolean(res?.demoMode));
    setStep('code');
  });
  const onConfirm = run(async () => {
    await api.post('/auth/pin-reset/confirm', { phone, code, newPin });
    setStep('done');
  });

  return (
    <InkScreen back="/login">
      <div className={`mt-12 ${card}`}>
        <h1 className="m-0 text-[32px] font-extrabold tracking-tight">{t('forgotPin.title')}</h1>
        {error && <div id={fe.errorId} className="error-banner m-0" role="alert">{error}</div>}

        {step === 'phone' && (
          <form onSubmit={onRequest} className="flex flex-col gap-4">
            <p className="m-0 text-sm leading-normal text-on-ink-muted">{t('forgotPin.intro')}</p>
            <div>
              <Label htmlFor="forgot-phone" className="text-on-ink">{t('login.phoneLabel')}</Label>
              <Input id="forgot-phone" {...fe.invalid('phone')} value={phone} onChange={(e) => setPhone(e.target.value)} inputMode="tel" autoComplete="tel" required className={onInkField} />
            </div>
            <Button variant="money" className="mb-0 focus-visible:outline-lime" disabled={submitting} type="submit">
              {submitting ? t('forgotPin.sending') : t('forgotPin.send')}
            </Button>
          </form>
        )}

        {step === 'code' && (
          <form onSubmit={onConfirm} className="flex flex-col gap-4">
            <p className="m-0 text-sm leading-normal text-on-ink-muted" role="status">{t('forgotPin.sent', { phone })}</p>
            {demoMode && <p className="m-0 rounded-xl border border-dashed border-on-ink/40 px-3 py-2 text-[13px] leading-snug text-on-ink">{t('forgotPin.demoNote')}</p>}
            <div>
              <Label htmlFor="forgot-code" className="text-on-ink">{t('forgotPin.codeLabel')}</Label>
              <Input id="forgot-code" {...fe.invalid('code')} value={code} onChange={(e) => setCode(e.target.value)} inputMode="numeric" autoComplete="one-time-code" pattern="\d{6}" maxLength={6} required className={onInkField} />
            </div>
            <div>
              <Label htmlFor="forgot-new-pin" className="text-on-ink">{t('forgotPin.newPinLabel')}</Label>
              <PasswordInput id="forgot-new-pin" {...fe.invalid('newPin')} value={newPin} onChange={(e) => setNewPin(e.target.value)} inputMode="numeric" autoComplete="new-password" pattern="\d{6}" maxLength={6} required className={onInkField} toggleClassName="text-on-ink-muted hover:text-on-ink focus-visible:ring-lime/40" />
            </div>
            <Button variant="money" className="mb-0 focus-visible:outline-lime" disabled={submitting} type="submit">
              {submitting ? t('forgotPin.saving') : t('forgotPin.save')}
            </Button>
            <button type="button" className="cursor-pointer border-0 bg-transparent p-0 text-sm font-semibold text-lime" onClick={() => { setStep('phone'); setCode(''); }}>
              {t('forgotPin.again')}
            </button>
          </form>
        )}

        {step === 'done' && (
          <>
            <p className="m-0 text-base leading-normal" role="status">{t('forgotPin.done')}</p>
            <Button asChild variant="money" className="mb-0">
              <Link to="/login">{t('forgotPin.toLogin')}</Link>
            </Button>
          </>
        )}
      </div>
    </InkScreen>
  );
}
