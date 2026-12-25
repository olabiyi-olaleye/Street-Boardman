import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { api } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import AdminLayout from '../../components/AdminLayout';
import { Button } from '../../components/ui/button';
import { Badge } from '../../components/ui/badge';
import { Input, PasswordInput } from '../../components/ui/input';
import { Label } from '../../components/ui/label';

// FEAT-072: each part of the page is one white panel with its own heading.
const PANEL = 'flex flex-col gap-3.5 rounded-3xl bg-surface p-[22px]';

function CodeInput({ value, onChange, id }) {
  return (
    <Input
      id={id}
      placeholder="123456"
      className="min-w-0 flex-1 text-lg font-semibold tracking-[0.2em]"
      value={value}
      onChange={(e) => onChange(e.target.value.replace(/\D/g, '').slice(0, 6))}
      inputMode="numeric"
      autoComplete="one-time-code"
      pattern="\d{6}"
      maxLength={6}
      required
    />
  );
}

// Staff passwords must be 12+ characters (TASK-036). Changing it signs out
// every other device; this one gets fresh cookies and stays signed in.
function ChangePassword({ required, onChanged }) {
  const { t } = useTranslation('admin');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    if (newPassword !== confirm) {
      setError(t('security.passwordMismatch'));
      return;
    }
    setBusy(true);
    try {
      await api.post('/auth/password', { currentPassword, newPassword });
      setCurrentPassword('');
      setNewPassword('');
      setConfirm('');
      await onChanged();
    } catch (err) {
      setError(err.message);
      setCurrentPassword('');
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className={PANEL} aria-labelledby="password-heading">
      <h2 id="password-heading" className="m-0 text-lg font-bold">{t('security.passwordLabel')}</h2>
      {required && <p className="m-0"><strong>{t('security.passwordTooShort')}</strong></p>}
      {error && <div className="error-banner" role="alert">{error}</div>}
      <form onSubmit={submit} className="flex flex-col gap-3">
        <div>
          <Label htmlFor="current-password">{t('security.currentPasswordLabel')}</Label>
          <PasswordInput id="current-password" autoComplete="current-password" value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} required kind="password" />
        </div>
        <div>
          <Label htmlFor="new-password">{t('security.newPasswordLabel')}</Label>
          <PasswordInput id="new-password" autoComplete="new-password" minLength={12} value={newPassword} onChange={(e) => setNewPassword(e.target.value)} required kind="password" />
        </div>
        <div>
          <Label htmlFor="confirm-password">{t('security.confirmPasswordLabel')}</Label>
          <PasswordInput id="confirm-password" autoComplete="new-password" value={confirm} onChange={(e) => setConfirm(e.target.value)} required kind="password" />
        </div>
        <p className="m-0 rounded-[10px] bg-[#fbebc8] px-3 py-2.5 text-[13px] text-[#7a4f00]">{t('security.signOutWarning')}</p>
        <Button variant="primary" type="submit" disabled={busy} className="mb-0">
          {busy ? t('security.saving') : t('security.changePassword')}
        </Button>
      </form>
    </section>
  );
}

// Staff MFA enrollment (TASK-031). Setup only turns MFA on after a real
// code from the authenticator app proves the key was actually saved —
// the server enforces that too, this just walks the admin through it.
export default function Security() {
  const { t } = useTranslation('admin');
  const { user, refresh } = useAuth();
  const gate = user?.staffSecurity;
  const gated = gate && gate.enforced && (gate.mfaRequired || gate.passwordChangeRequired);
  const [setup, setSetup] = useState(null); // { secret, otpauthUrl, qrDataUrl }
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);

  const run = async (fn) => {
    setError('');
    setNotice('');
    setBusy(true);
    try {
      await fn();
    } catch (err) {
      setError(err.message);
      setCode('');
    } finally {
      setBusy(false);
    }
  };

  const startSetup = () =>
    run(async () => {
      const { secret, otpauthUrl } = await api.post('/auth/mfa/setup');
      // Only this page needs a QR encoder, so it isn't in the main bundle.
      const QRCode = await import('qrcode');
      const qrDataUrl = await QRCode.toDataURL(otpauthUrl, { margin: 1, width: 220 });
      setSetup({ secret, otpauthUrl, qrDataUrl });
      setCode('');
    });

  const confirmSetup = (e) => {
    e.preventDefault();
    run(async () => {
      await api.post('/auth/mfa/setup/confirm', { code });
      setSetup(null);
      setCode('');
      await refresh();
      setNotice(t('security.mfaEnabledNotice'));
    });
  };

  const disable = (e) => {
    e.preventDefault();
    run(async () => {
      await api.post('/auth/mfa/disable', { code });
      setCode('');
      await refresh();
      setNotice(t('security.mfaDisabledNotice'));
    });
  };

  return (
    <AdminLayout title={t('security.title')}>
      {gated && (
        <div className="error-banner" role="alert">
          {t('security.lockedPrefix')}
          {[gate.mfaRequired && t('security.mfaAction'), gate.passwordChangeRequired && t('security.passwordAction')]
            .filter(Boolean)
            .join(' and ')}
          .
        </div>
      )}
      {error && <div className="error-banner" role="alert">{error}</div>}
      {notice && <div className="success-banner" role="status">{notice}</div>}

      <div className="grid items-start gap-4 [grid-template-columns:repeat(auto-fit,minmax(min(360px,100%),1fr))]">
        <section className={PANEL} aria-labelledby="mfa-heading">
          <div className="flex items-center justify-between gap-2.5">
            <h2 id="mfa-heading" className="m-0 text-lg font-bold">{t('security.twoFactor')}</h2>
            <Badge variant={user?.mfaEnabled ? 'open' : 'disputed'}>{user?.mfaEnabled ? t('security.on') : t('security.off')}</Badge>
          </div>
          {!user?.mfaEnabled && (
            <p className="m-0 text-sm leading-normal text-muted">{t('security.mfaDescription')}</p>
          )}

          {!user?.mfaEnabled && !setup && (
            <Button type="button" variant="primary" onClick={startSetup} disabled={busy} className="mb-0">
              {busy ? t('security.preparing') : t('security.setupButton')}
            </Button>
          )}

          {setup && (
            <ol className="m-0 flex list-decimal flex-col gap-3.5 pl-5 text-sm leading-normal marker:font-bold">
              <li>
                {t('security.scanStep')}
                <div className="mt-2.5 flex flex-wrap items-center gap-3.5">
                  <img src={setup.qrDataUrl} alt={t('security.qrAlt')} width={140} height={140} className="flex-none rounded-xl ring-1 ring-border" />
                  <span className="min-w-0 flex-1 text-[13px] text-muted">
                    {t('security.cantScan')}<a href={setup.otpauthUrl}>{t('security.openInApp')}</a>{t('security.orEnterKey')}
                    <br />
                    <code className="break-all text-sm tracking-wider text-ink">{setup.secret}</code>
                  </span>
                </div>
              </li>
              <li>
                <form onSubmit={confirmSetup}>
                  <Label htmlFor="mfa-setup-code" className="text-sm">{t('security.enterCodeLabel')}</Label>
                  <div className="mt-2 flex gap-2.5">
                    <CodeInput id="mfa-setup-code" value={code} onChange={setCode} />
                    <Button variant="primary" type="submit" disabled={busy || code.length !== 6} className="mb-0 w-auto px-[18px]">
                      {busy ? t('security.checking') : t('security.turnOn')}
                    </Button>
                  </div>
                </form>
              </li>
            </ol>
          )}

          {user?.mfaEnabled && (
            <form onSubmit={disable}>
              <p className="mt-0 text-sm text-muted">{t('security.disableHint')}</p>
              <Label htmlFor="mfa-disable-code">{t('security.authCodeLabel')}</Label>
              <div className="flex gap-2.5">
                <CodeInput id="mfa-disable-code" value={code} onChange={setCode} />
                <Button variant="destructive" type="submit" disabled={busy || code.length !== 6} className="mb-0 w-auto px-[18px]">
                  {t('security.turnOff')}
                </Button>
              </div>
            </form>
          )}
        </section>

        <ChangePassword
          required={Boolean(gate?.passwordChangeRequired)}
          onChanged={async () => {
            await refresh();
            setNotice(t('security.passwordChangedNotice'));
          }}
        />
      </div>
    </AdminLayout>
  );
}
