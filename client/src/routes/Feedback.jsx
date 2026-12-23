import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { BackLink } from '../components/AuthFrame';
import { Icon } from '../components/icons';
import { Button } from '../components/ui/button';
import { Label } from '../components/ui/label';
import { Textarea } from '../components/ui/input';
import { Page } from '../components/ui/page';

const HOME = { BETTER: '/better', BOARDMAN: '/boardman', ADMIN: '/admin' };
// Same rule as the server (feedbackSchema): a plain app path, nothing else.
const SAFE_PATH = /^\/[A-Za-z0-9\-._~/]{0,199}$/;

// Pilot feedback for every role (FEAT-066): the screen the tester came
// from is sent along, so staff see where the problem was.
export default function Feedback() {
  const { t } = useTranslation('common');
  const { user } = useAuth();
  const navigate = useNavigate();
  const { state } = useLocation();
  const from = SAFE_PATH.test(state?.from || '') ? state.from : HOME[user?.role] || '/';
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [sent, setSent] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const onSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await api.post('/feedback', { message, page: from });
      setSent(true);
      setMessage('');
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  // FEAT-068: a focused sheet (close button, no tab bar) — the tester is
  // mid-task elsewhere and this should feel like a detour, not a new place.
  return (
    <Page className="flex min-h-dvh flex-col gap-4 pb-8 pt-12">
      <BackLink onClick={() => navigate(from)} icon="close" label={t('feedback.close')} />
      <h1 className="m-0 text-[32px] font-extrabold tracking-[-0.03em]">{t('feedback.title')}</h1>
      <p className="m-0 text-[15px] leading-normal text-muted">{t('feedback.intro')}</p>
      {error && <div className="error-banner m-0" role="alert">{error}</div>}
      {sent ? (
        <>
          <div role="status" className="flex flex-col gap-3.5 rounded-[20px] bg-ink p-[22px] text-on-ink">
            <span className="flex size-11 items-center justify-center rounded-full bg-lime text-ink">
              <Icon name="check" size={22} strokeWidth={3} />
            </span>
            <p className="m-0 text-[17px] font-semibold">{t('feedback.thanks')}</p>
          </div>
          <Button variant="primary" className="mb-0" onClick={() => navigate(from)}>{t('feedback.back')}</Button>
        </>
      ) : (
        <form onSubmit={onSubmit} className="flex flex-col gap-4">
          <div>
            <Label htmlFor="feedback-message">{t('feedback.label')}</Label>
            <Textarea
              id="feedback-message"
              rows={7}
              maxLength={2000}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder={t('feedback.placeholder')}
              className="resize-none rounded-2xl leading-normal"
              aria-describedby="feedback-meta feedback-retention"
              required
            />
            <div id="feedback-meta" className="mt-1.5 flex justify-between gap-3 text-xs text-muted">
              <span className="truncate">{t('feedback.from', { page: from })}</span>
              <span className="shrink-0 tabular-nums">{t('feedback.count', { count: message.length })}</span>
            </div>
            {/* Matches FEEDBACK_RETENTION_DAYS in privacyService (FEAT-093). */}
            <p id="feedback-retention" className="mb-0 mt-1.5 text-xs leading-snug text-muted">{t('feedback.retention')}</p>
          </div>
          <div className="grid grid-cols-[1fr_2fr] gap-2.5">
            <Button variant="secondary" className="mb-0" type="button" onClick={() => navigate(from)}>{t('feedback.cancel')}</Button>
            <Button variant="primary" className="mb-0" type="submit" disabled={submitting || message.trim().length < 3}>
              {submitting ? t('feedback.sending') : t('feedback.send')}
            </Button>
          </div>
        </form>
      )}
    </Page>
  );
}
