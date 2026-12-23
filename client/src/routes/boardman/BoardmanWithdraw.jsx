import { useTranslation } from 'react-i18next';
import TopBar from '../../components/TopBar';
import BottomNav from '../../components/BottomNav';
import WithdrawForm from '../../components/WithdrawForm';
import { Page } from '../../components/ui/page';

export default function BoardmanWithdraw() {
  const { t } = useTranslation('boardman');
  return (
    <>
      <TopBar title={t('boardmanWithdraw.title')} back="/boardman/wallet" />
      <Page>
        <WithdrawForm profilePath="/boardman/profile" />
      </Page>
      <BottomNav role="BOARDMAN" />
    </>
  );
}
