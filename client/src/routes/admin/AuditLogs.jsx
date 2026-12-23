import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { api } from '../../api/client';
import AdminLayout from '../../components/AdminLayout';
import { Card } from '../../components/ui/card';

export default function AuditLogs() {
  const { t } = useTranslation('admin');
  const [logs, setLogs] = useState([]);

  useEffect(() => {
    api.get('/admin/audit-logs').then((d) => setLogs(d.logs));
  }, []);

  return (
    <>
      <AdminLayout title={t('auditLogs.title')}>
        {logs.map((log) => (
          <Card key={log.id}>
            <strong>{log.action}</strong>
            <p className="text-sm text-muted">{log.entityType} · {log.entityId}</p>
            <p className="text-sm text-muted">{new Date(log.createdAt).toLocaleString()}</p>
          </Card>
        ))}
      </AdminLayout>
    </>
  );
}
