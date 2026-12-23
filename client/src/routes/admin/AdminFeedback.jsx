import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { api } from '../../api/client';
import TopBar from '../../components/TopBar';
import BottomNav from '../../components/BottomNav';
import { Card } from '../../components/ui/card';
import { Label } from '../../components/ui/label';
import { Select } from '../../components/ui/input';
import { Page } from '../../components/ui/page';

const ROLES = ['BETTER', 'BOARDMAN', 'ADMIN'];

// What pilot testers said, newest first, with who and where (FEAT-066).
// The CSV is the easy way to share it; each download is audited.
export default function AdminFeedback() {
  const { t } = useTranslation('admin');
  const [role, setRole] = useState('');
  const [data, setData] = useState(null);

  useEffect(() => {
    api.get(`/admin/feedback${role ? `?role=${role}` : ''}`).then(setData);
  }, [role]);

  const csvHref = `/api/admin/feedback?format=csv${role ? `&role=${role}` : ''}`;

  return (
    <>
      <TopBar title={t('feedback.title')} />
      <Page>
        <div className="mb-4">
          <Label htmlFor="feedback-role">{t('feedback.filterLabel')}</Label>
          <Select id="feedback-role" value={role} onChange={(e) => setRole(ROLES.includes(e.target.value) ? e.target.value : '')}>
            <option value="">{t('feedback.all')}</option>
            {ROLES.map((r) => <option key={r} value={r}>{t(`feedback.roles.${r}`)}</option>)}
          </Select>
        </div>
        {data && (
          <p className="text-sm text-muted">
            {t('feedback.total', { count: data.page.total })} · <a href={csvHref} className="underline">{t('feedback.downloadCsv')}</a>
          </p>
        )}
        {data && data.feedback.length === 0 && <Card>{t('feedback.empty')}</Card>}
        {data?.feedback.map((f) => (
          <Card key={f.id}>
            <p className="m-0 whitespace-pre-wrap">{f.message}</p>
            <p className="mt-2 text-sm text-muted">{t('feedback.fromPage', { role: t(`feedback.roles.${f.role}`), page: f.page })}</p>
            <p className="m-0 text-sm text-muted">{f.user.fullName} · {f.user.phone} · {new Date(f.createdAt).toLocaleString()}</p>
          </Card>
        ))}
      </Page>
      <BottomNav role="ADMIN" />
    </>
  );
}
