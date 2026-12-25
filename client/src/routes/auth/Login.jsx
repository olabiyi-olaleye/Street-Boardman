import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { api } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import { Button } from '../../components/ui/button';
import { Input, PasswordInput } from '../../components/ui/input';
import { Label } from '../../components/ui/label';
import { InkScreen, onInkField } from '../../components/AuthFrame';
import { useFieldErrors } from '../../lib/useFieldErrors';

function homeFor(role) {
  if (role === 'ADMIN') return '/admin';
  if (role === 'BOARDMAN') return '/boardman';
  return '/better';
}

export default function Login() {
  const { t } = useTranslation('auth');
  const [phone, setPhone] = useState('');
  const [pin, setPin] = useState('');
  // Set when the server says this account needs a second factor (TASK-031):
  // a short-lived token proving the PIN step passed, not a session.
  const [mfaToken, setMfaToken] = useState(null);
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const fe = useFieldErrors('login', error);
  const [submitting, setSubmitting] = useState(false);
  const { refresh } = useAuth();
  const navigate = useNavigate();

  const finishLogin = async (user) => {
    await refresh();
    navigate(homeFor(user.role));
  };

  const onSubmitPin = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const data = await api.post('/auth/login', { phone, pin });
      if (data.mfaRequired) {
        setMfaToken(data.mfaToken);
        setPin('');
        return;
      }
      await finishLogin(data.user);
    } catch (err) {
      setError(err.message);
      fe.setFrom(err);
    } finally {
      setSubmitting(false);
    }
  };

  const onSubmitCode = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const { user } = await api.post('/auth/mfa/verify', { mfaToken, code });
      await finishLogin(user);
    } catch (err) {
      // The challenge token expires after a few minutes; past that the only
      // way forward is entering the PIN again.
      if (/expired/i.test(err.message)) setMfaToken(null);
      // A rejected code is useless; clearing it saves backspacing six
      // digits on a phone keypad before retrying.
      setCode('');
      setError(err.message);
      fe.setFrom(err);
    } finally {
      setSubmitting(false);
    }
  };

  const startOver = () => {
    setMfaToken(null);
    setCode('');
    setError('');
  };

  // FEAT-068: one frosted card on the ink ground for both steps, so the
  // MFA step reads as the same login continuing rather than a new page.
  const card = 'flex flex-col gap-4 rounded-[28px] border border-on-ink/20 bg-on-ink/10 px-[22px] py-6 shadow-[0_30px_60px_rgba(0,0,0,.35)] backdrop-blur-xl';

  if (mfaToken) {
    return (
      <InkScreen>
        <div className={`mt-16 ${card}`}>
          <span className="self-start rounded-full bg-on-ink/12 px-2.5 py-1 text-[11px] font-bold tracking-[0.08em]">{t('login.staffBadge')}</span>
          <h1 className="m-0 text-[30px] font-extrabold tracking-tight">{t('login.mfaTitle')}</h1>
          <p className="-mt-2 mb-0 text-sm leading-normal text-on-ink-muted">{t('login.mfaHint')}</p>
          {error && <div id={fe.errorId} className="error-banner m-0" role="alert">{error}</div>}
          <form onSubmit={onSubmitCode} className="flex flex-col gap-4">
            <div>
              <Label htmlFor="mfa-code" className="text-on-ink">{t('login.codeLabel')}</Label>
              <Input
                id="mfa-code" {...fe.invalid('code')}
                value={code}
                onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                inputMode="numeric"
                autoComplete="one-time-code"
                pattern="\d{6}"
                maxLength={6}
                autoFocus
                required
                className={`${onInkField} text-center font-display text-2xl font-bold tracking-[0.5em]`}
              />
            </div>
            <Button variant="money" className="mb-0 focus-visible:outline-lime" disabled={submitting || code.length !== 6} type="submit">
              {submitting ? t('login.verifying') : t('login.verify')}
            </Button>
          </form>
          <Button type="button" variant="onInk" className="mb-0 focus-visible:outline-lime" onClick={startOver}>
            {t('login.backToLogin')}
          </Button>
        </div>
      </InkScreen>
    );
  }

  return (
    <InkScreen back="/">
      <div className={`mt-12 ${card}`}>
        <h1 className="m-0 text-[32px] font-extrabold tracking-tight">{t('login.title')}</h1>
        {error && <div id={fe.errorId} className="error-banner m-0" role="alert">{error}</div>}
        <form onSubmit={onSubmitPin} className="flex flex-col gap-4">
          <div>
            <Label htmlFor="login-phone" className="text-on-ink">{t('login.phoneLabel')}</Label>
            <Input id="login-phone" {...fe.invalid('phone')} value={phone} onChange={(e) => setPhone(e.target.value)} inputMode="tel" autoComplete="tel" required className={onInkField} />
          </div>
          <div>
            <Label htmlFor="login-pin" className="text-on-ink">{t('login.pinLabel')}</Label>
            <PasswordInput id="login-pin" {...fe.invalid('pin')} value={pin} onChange={(e) => setPin(e.target.value)} autoComplete="current-password" required className={onInkField} toggleClassName="text-on-ink-muted hover:text-on-ink focus-visible:ring-lime/40" />
          </div>
          <Button variant="money" className="mb-0 focus-visible:outline-lime" disabled={submitting} type="submit">
            {submitting ? t('login.submitting') : t('login.submit')}
          </Button>
        </form>
        <p className="m-0 text-center text-sm">
          <Link to="/forgot-pin" className="font-semibold text-lime">{t('login.forgotPin')}</Link>
        </p>
        <p className="m-0 text-center text-sm text-on-ink-muted">
          {t('login.noAccount')} <Link to="/" className="font-semibold text-lime">{t('login.register')}</Link>
        </p>
      </div>
      <p className="mb-0 mt-auto pt-6 text-center text-[13px] leading-normal text-on-ink-muted">{t('login.staffNote')}</p>
    </InkScreen>
  );
}
