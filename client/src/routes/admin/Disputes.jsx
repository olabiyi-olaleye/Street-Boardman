import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { api } from '../../api/client';
import AdminLayout from '../../components/AdminLayout';
import { Button } from '../../components/ui/button';
import { StatusBadge } from '../../components/ui/status-badge';

export default function Disputes() {
  const { t } = useTranslation('admin');
  const [disputes, setDisputes] = useState([]);
  const [error, setError] = useState('');

  const load = () => api.get('/admin/disputes').then((d) => setDisputes(d.disputes));
  useEffect(() => { load(); }, []);

  const resolve = async (id, action) => {
    setError('');
    try {
      await api.patch(`/admin/disputes/${id}/resolve`, { action });
      load();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <>
      <AdminLayout title={t('disputes.title')}>
        {error && <div className="error-banner" role="alert">{error}</div>}
        {disputes.length === 0 && <p className="text-sm text-muted">{t('disputes.none')}</p>}
        {/* FEAT-071: each dispute is a decision card — the Better's reason,
            then the two outcomes with what each one does to the money. */}
        <div className="grid gap-3 lg:grid-cols-2">
          {disputes.map((d) => {
            const open = d.status === 'OPEN' || d.status === 'UNDER_REVIEW';
            return (
              <article key={d.id} data-testid="dispute-card" className={`flex flex-col gap-3 rounded-[20px] bg-surface p-5 ${open ? 'border-[1.5px] border-risk' : ''}`}>
                <div className="flex items-start justify-between gap-3">
                  <h2 className="m-0 text-lg font-bold">{d.competition.title}</h2>
                  <StatusBadge kind="dispute" status={d.status} className="shrink-0" />
                </div>
                <p className="m-0 text-[13px] text-muted">{t('disputes.raisedBy', { name: d.raisedByUser.fullName, phone: d.raisedByUser.phone })}</p>
                <blockquote className="m-0 rounded-[14px] bg-cream px-4 py-3 text-[15px] leading-normal">{d.reason}</blockquote>
                {open && (
                  <div className="grid gap-2.5">
                    <div>
                      <Button variant="primary" className="mb-1.5" onClick={() => resolve(d.id, 'CONFIRM')}>
                        {t('disputes.confirmPayout')}
                      </Button>
                      <p className="m-0 text-xs leading-snug text-muted">{t('disputes.confirmHint')}</p>
                    </div>
                    <div>
                      <Button variant="destructive" className="mb-1.5" onClick={() => resolve(d.id, 'CANCEL')}>
                        {t('disputes.cancelRefund')}
                      </Button>
                      <p className="m-0 text-xs leading-snug text-muted">{t('disputes.cancelHint')}</p>
                    </div>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      </AdminLayout>
    </>
  );
}
