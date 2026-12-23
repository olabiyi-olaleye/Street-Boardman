import { useTranslation } from 'react-i18next';
import TopBar from '../../components/TopBar';
import BottomNav from '../../components/BottomNav';
import ProfileView from '../../components/ProfileView';
import { Page } from '../../components/ui/page';

export default function Profile() {
  const { t } = useTranslation('better');
  return (
    <>
      <TopBar title={t('profile.title')} />
      <Page>
        {/* FEAT-080: limits, breaks and exclusion live one tap away, not on the betting screens. */}
        <ProfileView ns="better" links={[{ to: '/better/play-safely', label: t('profile.playSafely') }]} />
      </Page>
      <BottomNav role="BETTER" />
    </>
  );
}
