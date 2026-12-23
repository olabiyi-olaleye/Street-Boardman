import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { api } from '../../api/client';
import BottomNav from '../../components/BottomNav';
import TxnList from '../../components/TxnList';
import WalletHeader from '../../components/WalletHeader';
import { Page } from '../../components/ui/page';

export default function Wallet() {
  const { t } = useTranslation('better');
  const [wallet, setWallet] = useState(null);
  const [transactions, setTransactions] = useState([]);

  useEffect(() => {
    api.get('/wallet/me').then((d) => setWallet(d.wallet));
    api.get('/wallet/me/transactions').then((d) => setTransactions(d.transactions.slice(0, 10)));
  }, []);

  return (
    <>
      <WalletHeader title={t('wallet.title')} balance={wallet?.balance} depositTo="/better/deposit" withdrawTo="/better/withdraw" />
      <Page>
        <div className="mb-3 flex items-baseline justify-between">
          <h2 className="m-0 text-xl font-bold">{t('wallet.recentActivity')}</h2>
          <Link to="/better/transactions" className="text-[13px] font-semibold text-ink">{t('wallet.fullHistory')}</Link>
        </div>
        {transactions.length === 0 && <p className="text-sm text-muted">{t('transactionHistory.none')}</p>}
        <TxnList transactions={transactions} />
      </Page>
      <BottomNav role="BETTER" />
    </>
  );
}
