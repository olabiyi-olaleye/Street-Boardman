import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { api } from '../../api/client';
import { InkScreen } from '../../components/AuthFrame';
import { Button } from '../../components/ui/button';
import { StatusBadge } from '../../components/ui/status-badge';
import { categoryLabel } from '../../lib/category';

// Public (no auth, no TopBar/BottomNav) — reached via a link a Better
// shared. GET /tickets/:token (bettingService.getSharedTicket) never
// returns who placed the bet, only what and how it ended.
// FEAT-068: drawn as a paper ticket on the ink ground, so a screenshot of it
// shared on WhatsApp is recognisably a StreetBoardman ticket.
function Joiners() {
  const { t } = useTranslation('auth');
  return (
    <div className="mt-auto flex flex-col gap-1">
      <Button asChild variant="money" className="mb-0 focus-visible:outline-lime">
        <Link to="/">{t('sharedTicket.join')}</Link>
      </Button>
      <Link to="/" className="flex h-11 items-center justify-center text-sm font-semibold text-on-ink no-underline">
        {t('sharedTicket.goHome')}
      </Link>
    </div>
  );
}

export default function SharedTicket() {
  const { t } = useTranslation('auth');
  const { token } = useParams();
  const [ticket, setTicket] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api.get(`/tickets/${token}`)
      .then((d) => setTicket(d.ticket))
      .catch((err) => setError(err.message));
  }, [token]);

  if (error) {
    return (
      <InkScreen glow={false} center>
        <div className="error-banner m-0" role="alert">{error}</div>
        <Joiners />
      </InkScreen>
    );
  }

  if (!ticket) {
    return (
      <InkScreen glow={false} center>
        <p role="status" className="text-center text-on-ink-muted">{t('common:loading')}</p>
      </InkScreen>
    );
  }

  const category = categoryLabel(t, ticket.competition.category);

  return (
    <InkScreen glow={false} center>
      <article className="overflow-hidden rounded-[26px] bg-cream text-ink tabular-nums">
        <div className="flex flex-col gap-3.5 p-[22px]">
          <div className="flex items-center justify-between gap-3">
            <span className="text-[11px] font-bold tracking-[0.12em] text-muted">
              {t('sharedTicket.betId')} · <span>{ticket.betCode}</span>
            </span>
            <StatusBadge kind="bet" status={ticket.status} />
          </div>
          <div>
            <p className="m-0 text-xs text-muted">{t('sharedTicket.competition')}</p>
            <h1 className="mb-0 mt-0.5 text-[28px] font-extrabold leading-[1.1] tracking-tight">{ticket.competition.title}</h1>
            <p className="mb-0 mt-1 text-[13px] text-muted">{category}</p>
          </div>
        </div>
        <div aria-hidden="true" className="relative h-6">
          <span className="absolute -left-3 top-0 size-6 rounded-full bg-ink" />
          <span className="absolute -right-3 top-0 size-6 rounded-full bg-ink" />
          <span className="absolute inset-x-5 top-[11px] border-t-2 border-dashed border-[#d6cebb]" />
        </div>
        <dl className="m-0 grid grid-cols-2 gap-4 px-[22px] pb-6 pt-[18px]">
          <div>
            <dt className="text-xs text-muted">{t('sharedTicket.selection')}</dt>
            <dd className="m-0 mt-0.5 text-[17px] font-bold">{ticket.option}</dd>
          </div>
          <div>
            <dt className="text-xs text-muted">{t('sharedTicket.stake')}</dt>
            <dd className="m-0 mt-0.5 text-[17px] font-bold">₦{Number(ticket.stake).toLocaleString()}</dd>
          </div>
          <div className="col-span-2">
            <dt className="mb-1 text-xs text-muted">{t('sharedTicket.status')}</dt>
            <dd className="m-0"><StatusBadge kind="competition" status={ticket.competition.status} /></dd>
          </div>
          {ticket.winningOption && (
            <div className="col-span-2 flex items-baseline justify-between gap-3 rounded-2xl bg-ink p-3.5 text-on-ink">
              <dt className="text-[13px] text-on-ink-muted">{t('sharedTicket.result')}</dt>
              <dd className="m-0 text-right font-display text-2xl font-extrabold text-lime">{ticket.winningOption}</dd>
            </div>
          )}
        </dl>
      </article>
      <p className="m-0 text-center text-[13px] leading-normal text-on-ink-muted">{t('sharedTicket.privacy')}</p>
      <Joiners />
    </InkScreen>
  );
}
