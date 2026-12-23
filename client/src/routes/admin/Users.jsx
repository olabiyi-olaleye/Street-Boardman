import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { api } from '../../api/client';
import AdminLayout from '../../components/AdminLayout';
import { DataTable } from '../../components/AdminKit';
import { StatusBadge } from '../../components/ui/status-badge';
import { Button } from '../../components/ui/button';

export default function Users() {
  const { t } = useTranslation('admin');
  const [users, setUsers] = useState([]);
  const [error, setError] = useState('');

  const load = () => api.get('/admin/users').then((d) => setUsers(d.users));
  useEffect(() => { load(); }, []);

  const act = async (id, action) => {
    setError('');
    try {
      await api.patch(`/admin/users/${id}/${action}`);
      load();
    } catch (err) {
      setError(err.message);
    }
  };

  // FEAT-071: a plain table (scrolls sideways on phones), action per row.
  return (
    <>
      <AdminLayout title={t('users.title')}>
        {error && <div className="error-banner" role="alert">{error}</div>}
        <DataTable
          caption={t('users.title')}
          rows={users}
          columns={[
            { key: 'fullName', label: t('cols.name'), render: (u) => <strong>{u.fullName}</strong> },
            { key: 'phone', label: t('cols.phone') },
            { key: 'role', label: t('cols.role'), render: (u) => t(`roles.${u.role}`, { defaultValue: u.role }) },
            { key: 'status', label: t('cols.status'), render: (u) => <StatusBadge kind="user" status={u.status} /> },
            {
              key: 'action', label: t('cols.action'), align: 'right',
              render: (u) => u.role === 'ADMIN' ? null : u.status === 'ACTIVE'
                ? <Button variant="destructive" size="sm" onClick={() => act(u.id, 'suspend')}>{t('users.suspend')}</Button>
                : <Button variant="primary" size="sm" onClick={() => act(u.id, 'reactivate')}>{t('users.reactivate')}</Button>,
            },
          ]}
        />
      </AdminLayout>
    </>
  );
}
