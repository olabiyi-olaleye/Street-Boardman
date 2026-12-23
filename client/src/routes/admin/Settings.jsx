import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { api } from '../../api/client';
import AdminLayout from '../../components/AdminLayout';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { Label } from '../../components/ui/label';
import { Page } from '../../components/ui/page';

// One white tile per setting, value set large because it is what staff scan
// for; the hint is tied to the field for screen readers (FEAT-072).
function SettingField({ id, label, hint, value, onChange, ...inputProps }) {
  return (
    <div className="flex flex-col gap-2 rounded-[20px] bg-surface p-[18px]">
      <Label htmlFor={id} className="mb-0 text-sm font-semibold">{label}</Label>
      <Input
        id={id}
        type="number"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        aria-describedby={hint ? `${id}-hint` : undefined}
        className="text-xl font-bold"
        {...inputProps}
      />
      {hint && <p id={`${id}-hint`} className="m-0 text-xs leading-snug text-muted">{hint}</p>}
    </div>
  );
}

// Platform money limits by verification tier, in naira (FEAT-096). They
// apply to the next deposit, bet or withdrawal, unlike the rates above.
const LIMIT_FIELDS = ['tier0DailyDepositNgn', 'tier0MaxStakeNgn', 'kycRequiredAboveNgn', 'tier1DailyDepositNgn', 'tier1DailyWithdrawalNgn', 'largeTransactionNgn', 'largeDailyTotalNgn'];

// Shown in the public footer and on the Contact page; an empty field is
// hidden there (FEAT-103).
const BUSINESS_FIELDS = [
  ['businessName', { autoComplete: 'organization' }],
  ['businessRcNumber', {}],
  ['businessLicence', {}],
  ['businessAddress', { autoComplete: 'street-address' }],
  ['businessEmail', { type: 'email', autoComplete: 'email' }],
  ['businessPhone', { type: 'tel', autoComplete: 'tel' }],
];

export default function Settings() {
  const { t } = useTranslation('admin');
  const [settings, setSettings] = useState(null);
  const [boardmanRate, setBoardmanRate] = useState('');
  const [platformRate, setPlatformRate] = useState('');
  const [windowHours, setWindowHours] = useState('');
  const [minimumBetters, setMinimumBetters] = useState('');
  const [limits, setLimits] = useState({});
  const [business, setBusiness] = useState({});
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    api.get('/admin/settings').then((d) => {
      setSettings(d.settings);
      setBoardmanRate(String(d.settings.boardmanCommissionRate * 100));
      setPlatformRate(String(d.settings.platformCommissionRate * 100));
      setWindowHours(String(d.settings.resultConfirmationWindowHours));
      setMinimumBetters(String(d.settings.minimumBetters));
      setLimits(Object.fromEntries(LIMIT_FIELDS.map((k) => [k, String(d.settings[k])])));
      setBusiness(d.business || {});
    });
  }, []);

  const onSave = async (e) => {
    e.preventDefault();
    setError('');
    setMessage('');
    try {
      await api.patch('/admin/settings', {
        boardmanCommissionRate: Number(boardmanRate) / 100,
        platformCommissionRate: Number(platformRate) / 100,
        resultConfirmationWindowHours: Number(windowHours),
        minimumBetters: Number(minimumBetters),
        ...Object.fromEntries(LIMIT_FIELDS.map((k) => [k, Number(limits[k])])),
        business,
      });
      setMessage(t('settings.updated'));
    } catch (err) {
      setError(err.message);
    }
  };

  if (!settings) return <Page role="status">Loading...</Page>;

  return (
    <AdminLayout title={t('settings.title')}>
      <p className="mb-4 max-w-[720px] rounded-2xl bg-surface px-[18px] py-3.5 text-sm leading-relaxed text-muted">
        {t('settings.description')}
      </p>
      {error && <div className="error-banner" role="alert">{error}</div>}
      {message && <div className="success-banner" role="status">{message}</div>}
      <form onSubmit={onSave}>
        <div className="grid max-w-[900px] gap-3.5 [grid-template-columns:repeat(auto-fit,minmax(min(300px,100%),1fr))]">
          <SettingField id="boardman-rate" label={t('settings.boardmanRateLabel')} step="0.1" value={boardmanRate} onChange={setBoardmanRate} />
          <SettingField id="platform-rate" label={t('settings.platformRateLabel')} step="0.1" value={platformRate} onChange={setPlatformRate} />
          <SettingField id="confirmation-window" label={t('settings.confirmationWindowLabel')} hint={t('settings.confirmationWindowHint')} step="0.5" value={windowHours} onChange={setWindowHours} />
          <SettingField id="minimum-betters" label={t('settings.minimumBettersLabel')} hint={t('settings.minimumBettersHint')} step="1" min="1" value={minimumBetters} onChange={setMinimumBetters} />
        </div>
        <h2 className="mb-1 mt-7 text-lg font-bold">{t('settings.limitsTitle')}</h2>
        <p className="mb-3.5 mt-0 max-w-[720px] text-sm leading-relaxed text-muted">{t('settings.limitsIntro')}</p>
        <div className="grid max-w-[900px] gap-3.5 [grid-template-columns:repeat(auto-fit,minmax(min(300px,100%),1fr))]">
          {LIMIT_FIELDS.map((k) => (
            <SettingField
              key={k}
              id={`limit-${k}`}
              label={t(`settings.limits.${k}`)}
              step="1000"
              min="0"
              value={limits[k] ?? ''}
              onChange={(v) => setLimits((prev) => ({ ...prev, [k]: v }))}
            />
          ))}
        </div>
        <h2 className="mb-1 mt-7 text-lg font-bold">{t('settings.businessTitle')}</h2>
        <p className="mb-3.5 mt-0 max-w-[720px] text-sm leading-relaxed text-muted">{t('settings.businessIntro')}</p>
        <div className="grid max-w-[900px] gap-3.5 [grid-template-columns:repeat(auto-fit,minmax(min(300px,100%),1fr))]">
          {BUSINESS_FIELDS.map(([k, props]) => (
            <SettingField
              key={k}
              id={`business-${k}`}
              label={t(`settings.business.${k}`)}
              type="text"
              className="text-base font-semibold"
              {...props}
              value={business[k] ?? ''}
              onChange={(v) => setBusiness((prev) => ({ ...prev, [k]: v }))}
            />
          ))}
        </div>
        <div className="mt-5 flex flex-wrap items-center gap-3.5">
          <Button variant="primary" type="submit" className="mb-0 w-auto px-6">{t('settings.save')}</Button>
          <span className="text-[13px] text-muted">{t('settings.saveNote')}</span>
        </div>
      </form>
    </AdminLayout>
  );
}
