import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { api } from '../../api/client';
import TopBar from '../../components/TopBar';
import BottomNav from '../../components/BottomNav';
import { cn } from '../../lib/utils';
import { naira } from '../../lib/money';
import { Page } from '../../components/ui/page';

export default function Revenue() {
  const { t } = useTranslation('boardman');
  const [transactions, setTransactions] = useState([]);

  useEffect(() => {
    api.get('/wallet/me/transactions').then((d) => setTransactions(d.transactions.filter((txn) => txn.type === 'COMMISSION')));
  }, []);

  const total = transactions.reduce((sum, txn) => sum + Number(txn.amount), 0);

  // FEAT-070: the total is the headline; each row keeps the ledger note so a
  // Boardman can tell which competition paid it.
  return (
    <>
      <TopBar title={t('revenue.title')} back="/boardman/wallet" />
      <Page>
        <section className="mb-5 rounded-3xl bg-ink p-5 text-on-ink">
          <p className="m-0 text-[13px] text-on-ink-muted">{t('revenue.totalEarned')}</p>
          <p className="mb-0 mt-1 font-display text-[40px] font-extrabold leading-none text-lime tabular-nums">{naira(total)}</p>
        </section>
        <h2 className="mb-3 mt-0 text-xl font-bold">{t('revenue.history')}</h2>
        {transactions.length === 0 && <p className="text-sm text-muted">{t('revenue.none')}</p>}
        {transactions.length > 0 && (
          <ul className="m-0 list-none rounded-[20px] bg-surface px-4 py-1">
            {transactions.map((txn, i) => (
              <li key={txn.id} className={cn('flex items-center gap-3 py-3', i < transactions.length - 1 && 'border-b border-line')}>
                <div className="min-w-0 flex-1">
                  <p className="m-0 text-sm font-semibold">{txn.note}</p>
                  <p className="mb-0 mt-0.5 text-xs text-muted">{new Date(txn.createdAt).toLocaleString()}</p>
                </div>
                <strong className="shrink-0 text-sm text-won tabular-nums">+{naira(txn.amount)}</strong>
              </li>
            ))}
          </ul>
        )}
      </Page>
      <BottomNav role="BOARDMAN" />
    </>
  );
}
