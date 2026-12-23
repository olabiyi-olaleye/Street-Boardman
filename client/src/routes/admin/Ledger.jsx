import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { api } from '../../api/client';
import AdminLayout from '../../components/AdminLayout';
import { DataTable } from '../../components/AdminKit';
import { naira } from '../../lib/money';

export default function Ledger() {
  const { t } = useTranslation('admin');
  const [transactions, setTransactions] = useState([]);

  useEffect(() => {
    api.get('/admin/ledger').then((d) => setTransactions(d.transactions));
  }, []);

  return (
    <>
      <AdminLayout title={t('ledger.title')}>
        <DataTable
          caption={t('ledger.title')}
          rows={transactions}
          columns={[
            { key: 'createdAt', label: t('cols.when'), render: (x) => new Date(x.createdAt).toLocaleString() },
            { key: 'type', label: t('cols.type'), render: (x) => t(`common:txnType.${x.type}`, { defaultValue: x.type }) },
            { key: 'wallet', label: t('cols.wallet'), render: (x) => `${x.wallet.walletType} — ${x.wallet.user?.fullName || t('ledger.platform')}` },
            { key: 'amount', label: t('cols.amount'), align: 'right', render: (x) => <strong className={Number(x.amount) >= 0 ? 'text-won' : ''}>{Number(x.amount) >= 0 ? '+' : '−'}{naira(Math.abs(Number(x.amount)))}</strong> },
          ]}
        />
      </AdminLayout>
    </>
  );
}
