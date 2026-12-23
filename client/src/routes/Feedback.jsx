import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import TopBar from '../components/TopBar';
import BottomNav from '../components/BottomNav';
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

  return (
    <>
      <TopBar title={t('feedback.title')} />
      <Page>
        <p className="text-sm text-muted">{t('feedback.intro')}</p>
        {error && <div className="error-banner" role="alert">{error}</div>}
        {sent ? (
          <>
            <div className="success-banner" role="status">{t('feedback.thanks')}</div>
            <Button variant="primary" onClick={() => navigate(from)}>{t('feedback.back')}</Button>
          </>
        ) : (
          <form onSubmit={onSubmit}>
            <div className="mb-4">
              <Label htmlFor="feedback-message">{t('feedback.label')}</Label>
              <Textarea
                id="feedback-message"
                rows={6}
                maxLength={2000}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder={t('feedback.placeholder')}
                required
              />
            </div>
            <Button variant="primary" type="submit" disabled={submitting || message.trim().length < 3}>
              {submitting ? t('feedback.sending') : t('feedback.send')}
            </Button>
            <Button variant="secondary" type="button" onClick={() => navigate(from)}>{t('feedback.cancel')}</Button>
          </form>
        )}
      </Page>
      {user && <BottomNav role={user.role} />}
    </>
  );
}
