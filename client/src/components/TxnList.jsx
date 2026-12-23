import { useTranslation } from 'react-i18next';
import { cn } from '../lib/utils';
import { naira } from '../lib/money';

// FEAT-069: wallet activity as one white list with a readable label per
// type ("Bet stake", not BET_STAKE). Shared by Better and Boardman wallets
// and both full histories.
export default function TxnList({ transactions, showBalance = false }) {
  const { t } = useTranslation('common');
  if (!transactions.length) return null;
  return (
    <ul className="m-0 list-none rounded-[20px] bg-surface px-4 py-1">
      {transactions.map((txn, i) => {
        const amount = Number(txn.amount);
        return (
          <li key={txn.id} className={cn('flex items-center gap-3 py-3', i < transactions.length - 1 && 'border-b border-line')}>
            <div className="min-w-0 flex-1">
              <p className="m-0 text-sm font-semibold">
                {t(`txnType.${txn.type}`, { defaultValue: txn.type.replaceAll('_', ' ') })}
              </p>
              <p className="mb-0 mt-0.5 text-xs text-muted">
                {new Date(txn.createdAt).toLocaleString()}
                {showBalance && <> · {t('txnBalanceAfter', { amount: naira(txn.balanceAfter) })}</>}
              </p>
            </div>
            <span className={cn('shrink-0 text-sm font-bold tabular-nums', amount >= 0 ? 'text-won' : 'text-ink')}>
              {amount >= 0 ? '+' : '−'}{naira(Math.abs(amount))}
            </span>
          </li>
        );
      })}
    </ul>
  );
}
