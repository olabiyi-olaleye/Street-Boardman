import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import TopBar from '../components/TopBar';
import BottomNav from '../components/BottomNav';
import { Button } from '../components/ui/button';
import { Input, PasswordInput } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Page } from '../components/ui/page';

const PROFILE = { BETTER: '/better/profile', BOARDMAN: '/boardman/profile' };
const card = 'mb-3 rounded-[20px] bg-surface p-4';

// FEAT-081: Nigeria's data protection law (NDPA) gives users the right to a
// copy of their data and to erasure; the server has had both since FEAT-060.
// The download goes through the API client rather than a plain link, so an
// expired session is renewed instead of saving an error page. Deleting
// needs the PIN and the word DELETE (the server checks both), and the
// server refuses while money, open bets or live competitions remain.
export default function YourData() {
  const { t } = useTranslation('common');
  const { user, refresh } = useAuth();
  const navigate = useNavigate();
  const [error, setError] = useState('');
  const [downloading, setDownloading] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [pin, setPin] = useState('');
  const [confirm, setConfirm] = useState('');
  const [deleting, setDeleting] = useState(false);

  const download = async () => {
    setError('');
    setDownloading(true);
    try {
      const data = await api.get('/users/me/export');
      const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }));
      const a = document.createElement('a');
      a.href = url;
      a.download = `streetboardman-my-data-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      setError(err.message);
    } finally {
      setDownloading(false);
    }
  };

  const onDelete = async (e) => {
    e.preventDefault();
    setError('');
    setDeleting(true);
    try {
      await api.post('/users/me/delete', { pin, confirm });
      navigate('/', { replace: true });
      await refresh();
    } catch (err) {
      setError(err.message);
      setPin('');
      setDeleting(false);
    }
  };

  return (
    <>
      <TopBar title={t('yourData.title')} back={PROFILE[user?.role]} />
      <Page>
        {error && <div className="error-banner" role="alert">{error}</div>}
        <section className={card} aria-labelledby="export-title">
          <h2 id="export-title" className="mb-1 mt-0 text-[17px] font-bold">{t('yourData.exportTitle')}</h2>
          <p className="mb-3 mt-0 text-sm leading-normal text-muted">{t('yourData.exportText')}</p>
          <Button variant="primary" className="mb-0" disabled={downloading} onClick={download}>
            {downloading ? t('yourData.preparing') : t('yourData.exportButton')}
          </Button>
        </section>

        <section className={card} aria-labelledby="delete-title">
          <h2 id="delete-title" className="mb-1 mt-0 text-[17px] font-bold">{t('yourData.deleteTitle')}</h2>
          <p className="mb-3 mt-0 text-sm leading-normal text-muted">{t('yourData.deleteText')}</p>
          {deleteOpen ? (
            <form onSubmit={onDelete}>
              <div className="mb-3">
                <Label htmlFor="delete-pin">{t('yourData.pinLabel')}</Label>
                <PasswordInput id="delete-pin" inputMode="numeric" autoComplete="current-password" value={pin} onChange={(e) => setPin(e.target.value)} required />
              </div>
              <div className="mb-3">
                <Label htmlFor="delete-confirm">{t('yourData.confirmLabel')}</Label>
                <Input id="delete-confirm" autoComplete="off" autoCapitalize="characters" value={confirm} onChange={(e) => setConfirm(e.target.value)} required />
              </div>
              <div className="grid grid-cols-[1fr_2fr] gap-2.5">
                <Button variant="secondary" type="button" className="mb-0" onClick={() => setDeleteOpen(false)}>{t('yourData.keep')}</Button>
                <Button variant="destructive" type="submit" className="mb-0" disabled={deleting || confirm !== 'DELETE' || !pin}>
                  {t('yourData.deleteButton')}
                </Button>
              </div>
            </form>
          ) : (
            <Button variant="destructive" className="mb-0" onClick={() => setDeleteOpen(true)}>{t('yourData.deleteStart')}</Button>
          )}
        </section>
      </Page>
      {user?.role && user.role !== 'ADMIN' && <BottomNav role={user.role} />}
    </>
  );
}
