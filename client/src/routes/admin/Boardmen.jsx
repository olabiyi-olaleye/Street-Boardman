import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { api } from '../../api/client';
import AdminLayout from '../../components/AdminLayout';
import { DataTable } from '../../components/AdminKit';
import { StatusBadge } from '../../components/ui/status-badge';
import { Button } from '../../components/ui/button';

export default function Boardmen() {
  const { t } = useTranslation('admin');
  const [boardmen, setBoardmen] = useState([]);
  const [error, setError] = useState('');

  const load = () => api.get('/admin/boardmen').then((d) => setBoardmen(d.boardmen));
  useEffect(() => { load(); }, []);

  const act = async (id, action) => {
    setError('');
    try {
      await api.patch(`/admin/boardmen/${id}/${action}`);
      load();
    } catch (err) {
      setError(err.message);
    }
  };

  // FEAT-071: pending applications first, since they are the decisions
  // waiting on staff.
  const order = { PENDING_APPROVAL: 0, APPROVED: 1 };
  const sorted = [...boardmen].sort((a, b) => (order[a.approvalStatus] ?? 2) - (order[b.approvalStatus] ?? 2));

  return (
    <>
      <AdminLayout title={t('boardmen.title')}>
        {error && <div className="error-banner" role="alert">{error}</div>}
        <DataTable
          caption={t('boardmen.title')}
          rows={sorted}
          columns={[
            { key: 'name', label: t('cols.name'), render: (b) => <strong>{b.user.fullName}</strong> },
            { key: 'phone', label: t('cols.phone'), render: (b) => b.user.phone },
            { key: 'location', label: t('cols.location'), render: (b) => b.businessLocation },
            { key: 'status', label: t('cols.status'), render: (b) => <StatusBadge kind="approval" status={b.approvalStatus} /> },
            {
              key: 'action', label: t('cols.action'), align: 'right',
              render: (b) => (
                <span className="inline-flex gap-2">
                  {b.approvalStatus === 'PENDING_APPROVAL' && (
                    <>
                      <Button variant="primary" size="sm" onClick={() => act(b.id, 'approve')}>{t('boardmen.approve')}</Button>
                      <Button variant="destructive" size="sm" onClick={() => act(b.id, 'reject')}>{t('boardmen.reject')}</Button>
                    </>
                  )}
                  {b.approvalStatus === 'APPROVED' && (
                    <Button variant="destructive" size="sm" onClick={() => act(b.id, 'suspend')}>{t('boardmen.suspend')}</Button>
                  )}
                </span>
              ),
            },
          ]}
        />
      </AdminLayout>
    </>
  );
}
