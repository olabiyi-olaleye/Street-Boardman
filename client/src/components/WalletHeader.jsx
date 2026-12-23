import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import TopBar from './TopBar';
import { Icon } from './icons';
import { naira } from '../lib/money';

// FEAT-069: balance and the two money actions share the ink header panel;
// Deposit is lime (adds money), Withdraw is the quieter on-ink button.
// Boardmen have no deposit, so depositTo is optional and altAction can take
// its slot (FEAT-070).
export default function WalletHeader({ title, balance, depositTo, withdrawTo, altAction }) {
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
        ) : altAction ? (
          <Link to={altAction.to} className={`${action} bg-on-ink/12 text-on-ink`}>{altAction.label}</Link>
        ) : <span />}
        <Link to={withdrawTo} className={`${action} bg-on-ink/12 text-on-ink`}>
          <Icon name="up" size={18} strokeWidth={2.4} />{t('wallet.withdraw')}
        </Link>
      </div>
    </TopBar>
  );
}
