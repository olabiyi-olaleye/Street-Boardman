import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { api } from '../../api/client';
import BottomNav from '../../components/BottomNav';
import TxnList from '../../components/TxnList';
import WalletHeader from '../../components/WalletHeader';
import { Page } from '../../components/ui/page';

export default function BoardmanWallet() {
  const { t } = useTranslation('boardman');
  const [wallet, setWallet] = useState(null);
  const [transactions, setTransactions] = useState([]);

  useEffect(() => {
    api.get('/wallet/me').then((d) => setWallet(d.wallet));
    api.get('/wallet/me/transactions').then((d) => setTransactions(d.transactions.slice(0, 10)));
  }, []);

  return (
    <>
      <WalletHeader
        title={t('boardmanWallet.title')}
        balance={wallet?.balance}
        withdrawTo="/boardman/withdraw"
        altAction={{ to: '/boardman/revenue', label: t('boardmanWallet.commissionShort') }}
      />
      <Page>
        <h2 className="mb-3 mt-0 text-xl font-bold">{t('boardmanWallet.recentActivity')}</h2>
        {transactions.length === 0 && <p className="text-sm text-muted">{t('boardmanWallet.none')}</p>}
        <TxnList transactions={transactions} />
      </Page>
      <BottomNav role="BOARDMAN" />
    </>
  );
}
