import { useTranslation } from 'react-i18next';
import { Badge } from './badge';

// FEAT-067: every status the API returns gets its own chip and a human
// label, instead of the raw enum (BETTING_OPEN) all painted green.
const VARIANTS = {
  competition: {
    DRAFT: 'closed',
    BETTING_OPEN: 'open',
    BETTING_CLOSED: 'ink',
    PENDING_CONFIRMATION: 'pending',
    RESULT_CONFIRMED: 'open',
    DISPUTED: 'disputed',
    PAYOUT_PROCESSING: 'pending',
    COMPLETED: 'done',
    CANCELLED_REFUNDED: 'closed',
  },
  bet: { OPEN: 'open', WON: 'won', LOST: 'lost', REFUNDED: 'closed', VOID: 'closed' },
  approval: { PENDING_APPROVAL: 'pending', APPROVED: 'open', REJECTED: 'disputed', SUSPENDED: 'disputed' },
  user: { ACTIVE: 'open', SUSPENDED: 'disputed' },
  dispute: { OPEN: 'disputed', UNDER_REVIEW: 'pending', RESOLVED_CONFIRMED: 'open', RESOLVED_CANCELLED: 'closed' },
  withdrawal: { PENDING: 'pending', APPROVED: 'pending', PROCESSING: 'pending', PROCESSED: 'done', FAILED: 'disputed', REJECTED: 'closed' },
};

export function StatusBadge({ kind, status, className }) {
  const { t } = useTranslation('common');
  const variant = VARIANTS[kind]?.[status] ?? 'closed';
  const label = t(`status.${kind}.${status}`, { defaultValue: String(status).replaceAll('_', ' ').toLowerCase() });
  return <Badge variant={variant} className={className}>{label}</Badge>;
}
