import { useEffect, useState } from 'react';
import { useParams, Link, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { api } from '../../api/client';
import TopBar from '../../components/TopBar';
import BottomNav from '../../components/BottomNav';
import { Button } from '../../components/ui/button';
import { Input, Textarea } from '../../components/ui/input';
import { Label } from '../../components/ui/label';
import { Page } from '../../components/ui/page';
import { StatusBadge } from '../../components/ui/status-badge';
import { Icon } from '../../components/icons';
import { cn } from '../../lib/utils';
import { naira } from '../../lib/money';

// FEAT-069: where the competition is in its life, as five plain steps, so a
// Better can tell "waiting for the result" from "waiting for the money"
// without knowing the status enums. Derived from status only — no new API.
const STEPS = ['placed', 'closed', 'submitted', 'confirmed', 'paid'];
const STEP_REACHED = {
  BETTING_OPEN: 0,
  BETTING_CLOSED: 1,
  PENDING_CONFIRMATION: 2,
  DISPUTED: 2,
  RESULT_CONFIRMED: 3,
  PAYOUT_PROCESSING: 3,
  COMPLETED: 4,
};

export default function BetTicket() {
  const { t } = useTranslation('better');
  const { betCode } = useParams();
  // Set by CompetitionDetail right after a bet goes through (FEAT-069).
  const { state } = useLocation();
  const [bet, setBet] = useState(null);
  const [reason, setReason] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [shareUrl, setShareUrl] = useState('');
  const [shareError, setShareError] = useState('');
  const [sharing, setSharing] = useState(false);
  const [copied, setCopied] = useState(false);

  const load = () => api.get(`/bets/${betCode}`).then((d) => setBet(d.bet));

  useEffect(() => {
    load();
  }, [betCode]);

  const onShare = async () => {
    setShareError('');
    setSharing(true);
    try {
      const { path } = await api.post(`/bets/${betCode}/share`);
      setShareUrl(`${window.location.origin}${path}`);
    } catch (err) {
      setShareError(err.message);
    } finally {
      setSharing(false);
    }
  };

  const onCopy = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
    } catch {
      // Clipboard permission can be denied — the link is still selectable
      // in the input, so this isn't fatal.
    }
  };

  const onRaiseDispute = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await api.post(`/competitions/${bet.betOption.competition.id}/dispute`, { reason });
      load();
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  if (!bet) return <Page role="status">{t('common:loading')}</Page>;

  const dispute = bet.betOption.competition.disputes?.[0];
  // Matches resultService.raiseDispute: only possible while the Boardman's
  // submitted result is awaiting confirmation, same window the auto-confirm
  // sweep respects (see docs/ARCHITECTURE.md section 10), and only while no
  // dispute already exists on this competition.
  const canDispute = bet.betOption.competition.status === 'PENDING_CONFIRMATION' && !dispute;
  // Betting still open: potentialPayout is just a guess from when this bet
  // was placed. Once it's closed, competitionService.lockFinalPayouts has
  // already overwritten it with the real, final number.
  const bettingOpen = bet.betOption.competition.status === 'BETTING_OPEN';

  const competitionStatus = bet.betOption.competition.status;
  const reached = STEP_REACHED[competitionStatus];
  const card = 'mt-4 flex flex-col gap-2.5 rounded-[20px] bg-surface p-[18px]';

  return (
    <>
      <TopBar title={t('betTicket.title')} back="/better/my-bets" />
      <Page>
        {state?.placed && (
          <p role="status" className="animate-drop mx-auto mb-4 flex w-fit items-center gap-2.5 rounded-full bg-ink py-2 pl-3.5 pr-4 text-sm font-semibold text-on-ink">
            <span aria-hidden="true" className="size-2 rounded-full bg-lime" />
            {t('betTicket.placed', { pick: bet.betOption.label })}
          </p>
        )}
        <article className="overflow-hidden rounded-3xl bg-ink text-on-ink tabular-nums">
          <div className="flex flex-col gap-2.5 p-5">
            <div className="flex items-center justify-between gap-3">
              <span className="text-[11px] font-bold tracking-[0.12em] text-on-ink-muted">
                {t('betTicket.betId')} · <span>{bet.betCode}</span>
              </span>
              <span data-testid="ticket-status-row"><StatusBadge kind="bet" status={bet.status} /></span>
            </div>
            <h2 className="m-0 text-[26px] font-extrabold leading-tight">{bet.betOption.competition.title}</h2>
            <dl className="m-0 grid grid-cols-2 gap-2.5 text-[13px]">
              <div><dt className="text-on-ink-muted">{t('betTicket.selection')}</dt><dd className="m-0 text-base font-bold">{bet.betOption.label}</dd></div>
              <div><dt className="text-on-ink-muted">{t('betTicket.stake')}</dt><dd className="m-0 text-base font-bold">{naira(bet.stake)}</dd></div>
            </dl>
          </div>
          <div aria-hidden="true" className="mx-5 border-t-2 border-dashed border-on-ink/25" />
          <div className="px-5 pb-5 pt-4">
            <p className="m-0 text-[13px] text-on-ink-muted">{t('betTicket.payoutLabel')}</p>
            <p className={cn('mb-0 mt-0.5 font-display text-[30px] font-extrabold', bettingOpen ? 'text-on-ink' : 'text-lime')}>
              {bettingOpen ? t('betTicket.payoutPending') : naira(bet.potentialPayout)}
            </p>
            {!bettingOpen && <p className="m-0 text-sm font-semibold text-on-ink">{t('betTicket.ifPickWins')}</p>}
            <p className="mb-0 mt-1.5 text-[13px] leading-snug text-on-ink-muted">
              {bettingOpen ? t('betTicket.payoutNoticeOpen') : t('betTicket.payoutNoticeLocked')}
            </p>
          </div>
        </article>

        {reached != null && (
          <ol aria-label={t('betTicket.progress')} className="mb-0 mt-4 flex list-none flex-col gap-3 rounded-[20px] bg-surface p-4">
            {STEPS.map((step, i) => {
              const done = i <= reached;
              const current = i === reached + 1;
              return (
                <li
                  key={step}
                  aria-current={current ? 'step' : undefined}
                  className={cn('flex items-center gap-3 text-sm', done || current ? 'font-semibold text-ink' : 'text-muted')}
                >
                  <span
                    aria-hidden="true"
                    className={cn(
                      'flex size-[22px] shrink-0 items-center justify-center rounded-full border-2',
                      done ? 'border-won bg-won text-white' : current ? 'border-ink bg-transparent' : 'border-[#c9c2b1] bg-transparent'
                    )}
                  >
                    {done && <Icon name="check" size={12} strokeWidth={3.4} />}
                  </span>
                  {t(`betTicket.steps.${step}`)}
                  {done && <span className="sr-only">{t('betTicket.stepDone')}</span>}
                </li>
              );
            })}
          </ol>
        )}
        {competitionStatus === 'DISPUTED' && !dispute && (
          <p className="notice-banner mb-0 mt-4">{t('betTicket.disputedNotice')}</p>
        )}

        {canDispute && (
          <section className={cn(card, 'border-[1.5px] border-risk')}>
            <h2 className="m-0 text-[17px] font-bold">{t('betTicket.disputeTitle')}</h2>
            <p className="m-0 text-[13px] leading-normal text-muted">{t('betTicket.disputeHint')}</p>
            {error && <div className="error-banner m-0" role="alert">{error}</div>}
            <form onSubmit={onRaiseDispute} className="flex flex-col gap-2.5">
              <div>
                <Label htmlFor="dispute-reason">{t('betTicket.reasonLabel')}</Label>
                <Textarea
                  id="dispute-reason"
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  rows={3}
                  minLength={5}
                  className="resize-none"
                  required
                />
              </div>
              <Button variant="destructive" type="submit" disabled={submitting} className="mb-0">
                {submitting ? t('betTicket.reporting') : t('betTicket.reportProblem')}
              </Button>
            </form>
          </section>
        )}
        {dispute && (
          <p className="mb-0 mt-4 rounded-[18px] bg-[#f7ded8] p-4 text-sm leading-normal text-[#8e2f1c]" role="status">
            {t(`betTicket.disputeStatus.${dispute.status}`, {
              defaultValue: t('betTicket.disputeStatusFallback', { status: dispute.status }),
            })}
          </p>
        )}

        <section className={card}>
          <h2 className="m-0 text-[17px] font-bold">{t('betTicket.shareTitle')}</h2>
          <p className="m-0 text-[13px] leading-normal text-muted">{t('betTicket.shareHint')}</p>
          {shareError && <div className="error-banner m-0" role="alert">{shareError}</div>}
          {shareUrl ? (
            <div className="flex gap-2">
              <Label htmlFor="share-url" className="sr-only">{t('betTicket.shareableLinkLabel')}</Label>
              <Input id="share-url" value={shareUrl} readOnly onFocus={(e) => e.target.select()} className="min-w-0 flex-1 bg-cream py-3 text-sm" />
              <Button variant="primary" size="sm" type="button" onClick={onCopy} className="mb-0 w-auto shrink-0">
                {copied ? t('betTicket.copied') : t('betTicket.copyLink')}
              </Button>
            </div>
          ) : (
            <Button variant="secondary" type="button" onClick={onShare} disabled={sharing} className="mb-0">
              {sharing ? t('betTicket.gettingLink') : t('betTicket.getLink')}
            </Button>
          )}
        </section>

        <Link to="/better/my-bets" className="mt-5 block text-center text-sm font-semibold text-ink">{t('betTicket.backToMyBets')}</Link>
      </Page>
      <BottomNav role="BETTER" />
    </>
  );
}
