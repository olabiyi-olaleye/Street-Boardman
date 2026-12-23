import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { api } from '../../api/client';
import AdminLayout from '../../components/AdminLayout';
import { DataTable } from '../../components/AdminKit';
import { StatusBadge } from '../../components/ui/status-badge';
import { categoryLabel } from '../../lib/category';

export default function AdminCompetitions() {
  const { t } = useTranslation('admin');
  const [competitions, setCompetitions] = useState([]);

  useEffect(() => {
    api.get('/admin/competitions').then((d) => setCompetitions(d.competitions));
  }, []);

  return (
    <>
      <AdminLayout title={t('competitions.title')}>
        <DataTable
          caption={t('competitions.title')}
          rows={competitions}
          columns={[
            { key: 'title', label: t('cols.competition'), render: (c) => <strong>{c.title}</strong> },
            { key: 'boardman', label: t('cols.boardman'), render: (c) => `${c.boardmanProfile.user.fullName} · ${c.boardmanProfile.user.phone}` },
            { key: 'category', label: t('cols.category'), render: (c) => categoryLabel(t, c.category) },
            { key: 'deadline', label: t('cols.closes'), render: (c) => new Date(c.bettingDeadline).toLocaleString() },
            { key: 'status', label: t('cols.status'), render: (c) => <StatusBadge kind="competition" status={c.status} /> },
          ]}
        />
      </AdminLayout>
    </>
  );
}
