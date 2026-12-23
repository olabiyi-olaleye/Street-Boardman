import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { api } from '../../api/client';
import AdminLayout from '../../components/AdminLayout';
import { DataTable } from '../../components/AdminKit';
import { StatusBadge } from '../../components/ui/status-badge';
import { Badge } from '../../components/ui/badge';
import { Button } from '../../components/ui/button';
import { Input, Select } from '../../components/ui/input';
import { useAuth } from '../../context/AuthContext';

export default function Users() {
  const { t } = useTranslation('admin');
  const { user: me } = useAuth();
  const [users, setUsers] = useState([]);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');

  const load = () => api.get(`/admin/users${query ? `?q=${encodeURIComponent(query)}` : ''}`).then((d) => setUsers(d.users));
  useEffect(() => { load(); }, [query]);

  const act = async (id, action) => {
    setError('');
    try {
      await api.patch(`/admin/users/${id}/${action}`);
      load();
    } catch (err) {
      setError(err.message);
    }
  };

  // FEAT-084: staff roles decide what each admin can do (TASK-030). Only a
  // super admin may change them, and never their own (the server refuses).
  const setRole = async (id, staffRole) => {
    setError('');
    try {
      await api.patch(`/admin/staff/${id}/role`, { staffRole: staffRole || null });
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
        {/* FEAT-083: find a user by name or phone; the list shows one page. */}
        <form role="search" className="mb-4 flex max-w-xl gap-2" onSubmit={(e) => { e.preventDefault(); setQuery(search.trim()); }}>
          <label htmlFor="users-search" className="sr-only">{t('users.search')}</label>
          <Input id="users-search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder={t('users.searchPlaceholder')} className="min-w-0 py-2.5" />
          <Button variant="primary" size="sm" type="submit">{t('users.searchButton')}</Button>
        </form>
        <DataTable
          caption={t('users.title')}
          rows={users}
          columns={[
            { key: 'fullName', label: t('cols.name'), render: (u) => <strong>{u.fullName}</strong> },
            { key: 'phone', label: t('cols.phone') },
            {
              key: 'role', label: t('cols.role'),
              render: (u) => u.role !== 'ADMIN' ? t(`roles.${u.role}`, { defaultValue: u.role }) : (
                <>
                  <label htmlFor={`staff-role-${u.id}`} className="sr-only">{t('users.staffRoleFor', { name: u.fullName })}</label>
                  <Select
                    id={`staff-role-${u.id}`}
                    value={u.staffRole ?? ''}
                    disabled={u.id === me?.id}
                    title={u.id === me?.id ? t('users.ownRole') : undefined}
                    onChange={(e) => setRole(u.id, e.target.value)}
                    className="w-auto py-2 text-sm disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {['', 'SUPPORT', 'FINANCE', 'COMPLIANCE', 'SUPER_ADMIN'].map((r) => (
                      <option key={r || 'none'} value={r}>{t(`users.staffRoles.${r || 'NONE'}`)}</option>
                    ))}
                  </Select>
                </>
              ),
            },
            { key: 'status', label: t('cols.status'), render: (u) => (
              <div className="flex flex-wrap gap-1.5">
                <StatusBadge kind="user" status={u.status} />
                {u.ageRestrictedAt && <Badge variant="lost">{t('users.underage')}</Badge>}
              </div>
            ) },
            {
              key: 'action', label: t('cols.action'), align: 'right',
              render: (u) => u.role === 'ADMIN' ? null : (
                <div className="flex justify-end gap-2">
                  <Button asChild variant="secondary" size="sm">
                    <Link to={`/admin/adjustments?${new URLSearchParams({ user: u.id, name: u.fullName })}`}>{t('users.adjust')}</Link>
                  </Button>
                  {u.status === 'ACTIVE'
                    ? <Button variant="destructive" size="sm" onClick={() => act(u.id, 'suspend')}>{t('users.suspend')}</Button>
                    : <Button variant="primary" size="sm" onClick={() => act(u.id, 'reactivate')}>{t('users.reactivate')}</Button>}
                </div>
              ),
            },
          ]}
        />
      </AdminLayout>
    </>
  );
}
