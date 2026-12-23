import { Trans, useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';

// Terms + privacy tick box at sign-up (FEAT-102). Rendered only while the
// server's REQUIRE_POLICY_CONSENT is on, which stays off until the real
// documents exist. Links open in a new tab so the half-filled form survives.
// Boardmen also accept the Boardman agreement (FEAT-105).
export default function PolicyConsent({ id, checked, onChange, boardman = false, ...aria }) {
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
      <span>
        <Trans
          t={t}
          i18nKey={boardman ? 'consent.labelBoardman' : 'consent.label'}
          components={{
            terms: <Link to="/legal/terms" target="_blank" rel="noopener" className="font-semibold" />,
            agreement: <Link to="/legal/boardman-agreement" target="_blank" rel="noopener" className="font-semibold" />,
            privacy: <Link to="/legal/privacy" target="_blank" rel="noopener" className="font-semibold" />,
          }}
        />
      </span>
    </label>
  );
}
