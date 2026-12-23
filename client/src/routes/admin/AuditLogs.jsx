import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { api } from '../../api/client';
import AdminLayout from '../../components/AdminLayout';
import { DataTable } from '../../components/AdminKit';

export default function AuditLogs() {
  const { t } = useTranslation('admin');
  const [logs, setLogs] = useState([]);

  useEffect(() => {
    api.get('/admin/audit-logs').then((d) => setLogs(d.logs));
  }, []);

  return (
    <>
      <AdminLayout title={t('auditLogs.title')}>
        <DataTable
          caption={t('auditLogs.title')}
          rows={logs}
          columns={[
            { key: 'createdAt', label: t('cols.when'), render: (l) => new Date(l.createdAt).toLocaleString() },
            { key: 'action', label: t('cols.action'), render: (l) => <strong>{l.action}</strong> },
            { key: 'entity', label: t('cols.entity'), render: (l) => <span className="text-muted">{l.entityType} · {l.entityId}</span> },
          ]}
        />
      </AdminLayout>
    </>
  );
}
