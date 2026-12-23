import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { api } from '../../api/client';
import AdminLayout from '../../components/AdminLayout';
import { Button } from '../../components/ui/button';
import { Card } from '../../components/ui/card';
import { Input } from '../../components/ui/input';
import { cn } from '../../lib/utils';

const ROLES = ['BETTER', 'BOARDMAN', 'ADMIN'];

// What pilot testers said, newest first, with who and where (FEAT-066).
// The CSV is the easy way to share it; each download is audited.
export default function AdminFeedback() {
  const { t } = useTranslation('admin');
  const [role, setRole] = useState('');
  const [query, setQuery] = useState('');
  const [data, setData] = useState(null);

  useEffect(() => {
    api.get(`/admin/feedback${role ? `?role=${role}` : ''}`).then(setData);
  }, [role]);

  const csvHref = `/api/admin/feedback?format=csv${role ? `&role=${role}` : ''}`;
  // Search only narrows the page already loaded (FEAT-072): the pilot has a
  // few hundred messages at most, so it needs no server round trip.
  const needle = query.trim().toLowerCase();
  const shown = (data?.feedback ?? []).filter(
    (f) => !needle || `${f.message} ${f.page} ${f.user.fullName}`.toLowerCase().includes(needle)
  );

  return (
    <AdminLayout title={t('feedback.title')}>
      <div className="-mt-2 mb-4 flex flex-wrap items-center justify-between gap-3">
        <p className="m-0 text-sm text-muted">{data && t('feedback.total', { count: data.page.total })}</p>
        <Button asChild variant="secondary" size="sm">
          <a href={csvHref}>{t('feedback.downloadCsv')}</a>
        </Button>
      </div>
      <div className="mb-[18px] flex flex-wrap items-center gap-2.5">
        <div role="group" aria-label={t('feedback.filterLabel')} className="flex rounded-[14px] bg-[#ddd5c3] p-1">
          {['', ...ROLES].map((r) => (
            <button
              key={r || 'ALL'}
              type="button"
              aria-pressed={role === r}
              onClick={() => setRole(r)}
              className={cn(
                'h-[38px] cursor-pointer rounded-[11px] border-0 px-3.5 text-[13px] font-semibold text-ink',
                role === r ? 'bg-surface' : 'bg-transparent'
              )}
            >
              {r ? t(`feedback.roles.${r}`) : t('feedback.all')}
            </button>
          ))}
        </div>
        <label htmlFor="feedback-search" className="sr-only">{t('feedback.search')}</label>
        <Input
          id="feedback-search"
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={t('feedback.searchPlaceholder')}
          className="min-w-0 flex-[1_1_220px] py-2.5"
        />
      </div>
      {data && data.feedback.length === 0 && <Card>{t('feedback.empty')}</Card>}
      {data && data.feedback.length > 0 && shown.length === 0 && <Card>{t('feedback.noMatch')}</Card>}
      <div className="grid gap-3.5 [grid-template-columns:repeat(auto-fill,minmax(min(320px,100%),1fr))]">
        {shown.map((f) => (
          <article key={f.id} className="flex flex-col gap-3 rounded-[20px] bg-surface p-[18px]">
            <p className="m-0 whitespace-pre-wrap text-base leading-normal">{f.message}</p>
            <div className="mt-auto flex flex-col gap-1 text-xs text-muted">
              <span className="font-semibold text-ink">{t('feedback.fromPage', { role: t(`feedback.roles.${f.role}`), page: f.page })}</span>
              <span>{f.user.fullName} · {f.user.phone} · {new Date(f.createdAt).toLocaleString()}</span>
            </div>
          </article>
        ))}
      </div>
    </AdminLayout>
  );
}
