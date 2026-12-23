import { useTranslation } from 'react-i18next';

// The 18+ declaration both sign-up forms require (FEAT-085). A native
// required checkbox, so the browser blocks submit and screen readers
// announce it as required; the server enforces it too.
export default function AdultConfirm({ id, checked, onChange, ...aria }) {
  const { t } = useTranslation('auth');
  return (
    <label htmlFor={id} className="flex items-start gap-2.5 text-sm leading-snug">
      <input
        id={id}
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        required
        {...aria}
        className="mt-0.5 size-[18px] shrink-0 accent-ink"
      />
      <span>{t('adult.label')}</span>
    </label>
  );
}
