import { useTranslation } from 'react-i18next';
import TopBar from '../../components/TopBar';
import BottomNav from '../../components/BottomNav';
import WithdrawForm from '../../components/WithdrawForm';
import { Page } from '../../components/ui/page';

export default function Withdraw() {
  const { t } = useTranslation('better');
  return (
    <>
      <TopBar title={t('withdraw.title')} back="/better/wallet" />
      <Page>
        <WithdrawForm profilePath="/better/profile" />
      </Page>
      <BottomNav role="BETTER" />
    </>
  );
}
