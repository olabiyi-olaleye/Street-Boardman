import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { api } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import AdminLayout from '../../components/AdminLayout';
import { Page } from '../../components/ui/page';
import { Kpi, KpiRow } from '../../components/AdminKit';
import { naira } from '../../lib/money';

// During the grace period, says exactly what's missing and the date admin
// tools lock. After it, ProtectedRoute redirects to /admin/security instead.
function StaffSecurityBanner({ gate }) {
  const { t } = useTranslation('admin');
  if (!gate || (!gate.mfaRequired && !gate.passwordChangeRequired)) return null;
  const needs = [
    gate.mfaRequired && t('overview.securityBanner.mfaAction'),
    gate.passwordChangeRequired && t('overview.securityBanner.passwordAction'),
  ].filter(Boolean);
  const deadline = gate.enforcedFrom
    ? new Date(gate.enforcedFrom).toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric' })
    : null;
  return (
    <div className="error-banner" role="alert">
      {t('overview.securityBanner.prefix', { actions: needs.join(' and ') })}
      {deadline && t('overview.securityBanner.lockedSuffix', { date: deadline })}{' '}
      <Link to="/admin/security">{t('overview.securityBanner.accountSecurity')}</Link>
    </div>
  );
}

export default function AdminOverview() {
  const { t } = useTranslation('admin');
  const { user } = useAuth();
  const [overview, setOverview] = useState(null);

  useEffect(() => {
    api.get('/admin/overview').then(setOverview);
  }, []);

  if (!overview) return <Page role="status">Loading...</Page>;

  return (
    <>
      <AdminLayout title={t('overview.title')}>
        <StaffSecurityBanner gate={user?.staffSecurity} />
        {/* FEAT-071: KPI tiles; the old "Manage" link list is gone because the
            side menu now reaches every admin screen. */}
        <KpiRow>
          <Kpi highlight label={t('overview.platformRevenue')} value={naira(overview.platformRevenue)} />
          <Kpi label={t('overview.registeredBetters')} value={overview.userCount} />
          <Kpi label={t('overview.boardmen')} value={overview.boardmanCount} />
          <Kpi label={t('overview.competitions')} value={overview.competitionCount} />
          <Kpi label={t('overview.totalBets')} value={overview.betCount} />
        </KpiRow>
      </AdminLayout>
    </>
  );
}
