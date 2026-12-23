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
        <ProfileView ns="better" />
      </Page>
      <BottomNav role="BETTER" />
    </>
  );
}
