import { useTranslation } from 'react-i18next';
import { useAuth } from '../../context/AuthContext';
import TopBar from '../../components/TopBar';
import BottomNav from '../../components/BottomNav';
import ProfileView from '../../components/ProfileView';
import { StatusBadge } from '../../components/ui/status-badge';
import { Page } from '../../components/ui/page';

// FEAT-070: same layout as the Better profile, plus the Boardman-only rows.
export default function BoardmanProfile() {
  const { t } = useTranslation('boardman');
  const { boardmanProfile } = useAuth();
  const row = 'flex items-center justify-between gap-3 border-t border-line py-3';

  return (
    <>
      <TopBar title={t('profile.title')} />
      <Page>
        <ProfileView ns="boardman" editLocation>
          <div className={row}>
            <dt className="text-sm text-muted">{t('profile.location')}</dt>
            <dd className="m-0 text-right text-sm font-semibold">{boardmanProfile?.businessLocation}</dd>
          </div>
          <div className={row}>
            <dt className="text-sm text-muted">{t('profile.approvalStatus')}</dt>
            <dd className="m-0"><StatusBadge kind="approval" status={boardmanProfile?.approvalStatus} /></dd>
          </div>
          {boardmanProfile?.commissionRateOverride != null && (
            <div className={row}>
              <dt className="text-sm text-muted">{t('profile.commissionRate')}</dt>
              <dd className="m-0 text-sm font-semibold tabular-nums">{(boardmanProfile.commissionRateOverride * 100).toFixed(1)}%</dd>
            </div>
          )}
        </ProfileView>
      </Page>
      <BottomNav role="BOARDMAN" />
    </>
  );
}
