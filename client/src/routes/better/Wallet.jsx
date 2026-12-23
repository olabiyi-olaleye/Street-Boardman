import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { api } from '../../api/client';
import TopBar from '../../components/TopBar';
import BottomNav from '../../components/BottomNav';
import TxnList from '../../components/TxnList';
import { Icon } from '../../components/icons';
import { Page } from '../../components/ui/page';
import { naira } from '../../lib/money';

// FEAT-069: balance and the two money actions share the ink header panel;
// Deposit is lime (adds money), Withdraw is the quieter on-ink button.
export function WalletHeader({ title, balance, depositTo, withdrawTo }) {
  const { t } = useTranslation('better');
  const action = 'flex h-[50px] items-center justify-center gap-1.5 rounded-[14px] font-bold no-underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime';
  return (
    <TopBar title={title}>
      <p className="mb-0 mt-4 text-[13px] text-on-ink-muted">{t('wallet.balance')}</p>
      <p className="mb-0 mt-1 font-display text-[44px] font-extrabold leading-none tracking-[-0.03em] tabular-nums">
        {balance != null ? naira(balance) : '₦…'}
      </p>
      <div className="mt-4 grid grid-cols-2 gap-2.5">
        {depositTo ? (
          <Link to={depositTo} className={`${action} bg-lime text-ink`}>
            <Icon name="plus" size={18} strokeWidth={2.4} />{t('wallet.deposit')}
          </Link>
        ) : <span />}
        <Link to={withdrawTo} className={`${action} bg-on-ink/12 text-on-ink`}>
          <Icon name="up" size={18} strokeWidth={2.4} />{t('wallet.withdraw')}
        </Link>
      </div>
    </TopBar>
  );
}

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
