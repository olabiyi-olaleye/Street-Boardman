import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { api } from '../../api/client';
import TopBar from '../../components/TopBar';
import BottomNav from '../../components/BottomNav';
import { Button } from '../../components/ui/button';
import { Input, Textarea } from '../../components/ui/input';
import { Label } from '../../components/ui/label';
import { StatusBadge } from '../../components/ui/status-badge';
import { Page } from '../../components/ui/page';
import { naira } from '../../lib/money';

export default function CompetitionManage() {
  const { t } = useTranslation('boardman');
  const { id } = useParams();
  const [competition, setCompetition] = useState(null);
  const [bets, setBets] = useState([]);
  const [winningOptionId, setWinningOptionId] = useState('');
  const [finalScore, setFinalScore] = useState('');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  // FEAT-070: closing betting can't be undone, so it takes a second tap.
  const [confirmClose, setConfirmClose] = useState(false);
  const [cancelOpen, setCancelOpen] = useState(false);
  const [cancelReason, setCancelReason] = useState('');

  const load = () => {
    api.get(`/competitions/${id}`).then((d) => setCompetition(d.competition));
    api.get(`/competitions/${id}/bets`).then((d) => setBets(d.bets)).catch(() => {});
  };

  useEffect(() => { load(); }, [id]);

  const totalStaked = bets.reduce((sum, b) => sum + Number(b.stake), 0);

  const onCloseBetting = async () => {
    setError('');
    try {
      await api.patch(`/competitions/${id}/close-betting`);
      setConfirmClose(false);
      load();
    } catch (err) {
      setError(err.message);
    }
  };

  // FEAT-079: a match that doesn't happen (rain, no-show) needs a way to
  // give everyone their stake back. Only before a result is in, as the
  // server enforces; after that it is a dispute for an admin.
  const onCancel = async (e) => {
    e.preventDefault();
    setError('');
    try {
      const d = await api.post(`/competitions/${id}/cancel`, { reason: cancelReason.trim() });
      setCancelOpen(false);
      setMessage(t('manage.cancelledMessage', { count: d.refundedBets }));
      load();
    } catch (err) {
      setError(err.message);
    }
  };

  const onSubmitResult = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await api.post(`/competitions/${id}/result`, { winningOptionId, finalScore, notes });
      setMessage(t('manage.resultSubmitted'));
      load();
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  if (!competition) return <Page role="status">{t('common:loading')}</Page>;

  const status = competition.status;
  const staked = Object.fromEntries(competition.betOptions.map((o) => [o.id, 0]));
  bets.forEach((b) => { if (b.betOption?.id in staked) staked[b.betOption.id] += Number(b.stake); });
  const card = 'mb-3 rounded-[20px] bg-surface p-4';

  return (
    <>
      <TopBar title={t('manage.topTitle')} back="/boardman/active" />
      <Page>
        <div className="flex items-start justify-between gap-3">
          <h2 className="m-0 text-[28px] font-extrabold leading-tight tracking-tight">{competition.title}</h2>
          <StatusBadge kind="competition" status={status} className="mt-1.5 shrink-0" />
        </div>
        <p className="mb-4 mt-1 text-sm text-muted">
          {t('manage.deadline', { date: new Date(competition.bettingDeadline).toLocaleString() })}
        </p>

        {error && <div className="error-banner" role="alert">{error}</div>}
        {message && <div className="success-banner" role="status">{message}</div>}

        <section className="mb-3 rounded-3xl bg-ink p-5 text-on-ink">
          <p className="m-0 text-[13px] text-on-ink-muted">{t('manage.totalStaked')}</p>
          <p className="mb-0 mt-1 font-display text-[36px] font-extrabold leading-none tabular-nums">{naira(totalStaked)}</p>
          <p className="mb-3 mt-1 text-[13px] text-on-ink-muted">{t('manage.betsReceivedCount', { count: bets.length })}</p>
          <ul className="m-0 flex list-none flex-col gap-2.5 p-0">
            {competition.betOptions.map((o) => {
              const pct = totalStaked ? Math.round((staked[o.id] / totalStaked) * 100) : 0;
              return (
                <li key={o.id} className="text-[13px]">
                  <div className="mb-1 flex justify-between gap-3"><span className="font-semibold">{o.label}</span><span className="tabular-nums text-on-ink-muted">{naira(staked[o.id])} · {pct}%</span></div>
                  <span aria-hidden="true" className="block h-1.5 rounded bg-on-ink/15"><span className="block h-1.5 rounded bg-lime" style={{ width: `${pct}%` }} /></span>
                </li>
              );
            })}
          </ul>
        </section>

        {status === 'BETTING_OPEN' && (
          confirmClose ? (
            <div className={card} role="group" aria-labelledby="close-confirm">
              <p id="close-confirm" className="mb-3 mt-0 text-sm leading-normal">{t('manage.closeConfirm')}</p>
              <div className="grid grid-cols-[1fr_2fr] gap-2.5">
                <Button variant="secondary" className="mb-0" onClick={() => setConfirmClose(false)}>{t('manage.cancel')}</Button>
                <Button variant="primary" className="mb-0" onClick={onCloseBetting}>{t('manage.closeBetting')}</Button>
              </div>
            </div>
          ) : (
            <Button variant="primary" onClick={() => setConfirmClose(true)}>{t('manage.closeBetting')}</Button>
          )
        )}

        {status === 'BETTING_CLOSED' && (
          <section className={card} aria-labelledby="submit-title">
            <h2 id="submit-title" className="mb-3 mt-0 text-[17px] font-bold">{t('manage.submitResult')}</h2>
            <form onSubmit={onSubmitResult}>
              <fieldset className="m-0 mb-3 flex flex-col gap-2 border-0 p-0">
                <legend className="mb-2 text-[13px] font-semibold">{t('manage.winnerLabel')}</legend>
                {competition.betOptions.map((opt) => (
                  <label key={opt.id} className="flex cursor-pointer items-center gap-3 rounded-[14px] border-2 border-line px-3.5 py-3 has-[:checked]:border-ink">
                    <input
                      type="radio"
                      name="winner"
                      value={opt.id}
                      checked={winningOptionId === opt.id}
                      onChange={() => setWinningOptionId(opt.id)}
                      className="size-[18px] accent-ink"
                    />
                    <span className="font-semibold">{opt.label}</span>
                  </label>
                ))}
              </fieldset>
              <div className="mb-3">
                <Label htmlFor="final-score">{t('manage.finalScoreLabel')}</Label>
                <Input id="final-score" value={finalScore} onChange={(e) => setFinalScore(e.target.value)} placeholder={t('manage.finalScorePlaceholder')} />
              </div>
              <div className="mb-4">
                <Label htmlFor="result-notes">{t('manage.notesLabel')}</Label>
                <Textarea id="result-notes" value={notes} onChange={(e) => setNotes(e.target.value)} rows={3} className="resize-none" />
              </div>
              <Button variant="primary" type="submit" className="mb-0" disabled={!winningOptionId || submitting}>
                {submitting ? t('manage.submitting') : t('manage.submitResultBtn')}
              </Button>
            </form>
          </section>
        )}

        {status === 'PENDING_CONFIRMATION' && <p className="notice-banner">{t('manage.pendingNotice')}</p>}
        {status === 'DISPUTED' && <p className="error-banner">{t('manage.disputedNotice')}</p>}
        {['RESULT_CONFIRMED', 'PAYOUT_PROCESSING', 'COMPLETED'].includes(status) && competition.result && (
          <p className="success-banner">{t('manage.resultFinal', { winner: competition.betOptions.find((o) => o.id === competition.result.winningOptionId)?.label ?? '' })}</p>
        )}

        {['DRAFT', 'BETTING_OPEN', 'BETTING_CLOSED'].includes(status) && (
          cancelOpen ? (
            <form className={`${card} mt-3 border-[1.5px] border-risk`} onSubmit={onCancel} aria-labelledby="cancel-title">
              <h2 id="cancel-title" className="mb-1 mt-0 text-[17px] font-bold">{t('manage.cancelTitle')}</h2>
              <p className="mb-3 mt-0 text-sm leading-normal text-muted">{t('manage.cancelExplain', { count: bets.length })}</p>
              <Label htmlFor="cancel-reason">{t('manage.cancelReasonLabel')}</Label>
              <Textarea id="cancel-reason" rows={2} maxLength={500} className="mb-3 resize-none" value={cancelReason} onChange={(e) => setCancelReason(e.target.value)} placeholder={t('manage.cancelReasonPlaceholder')} />
              <div className="grid grid-cols-[1fr_2fr] gap-2.5">
                <Button variant="secondary" type="button" className="mb-0" onClick={() => setCancelOpen(false)}>{t('manage.keepIt')}</Button>
                <Button variant="destructive" type="submit" className="mb-0" disabled={cancelReason.trim().length < 5}>{t('manage.cancelConfirm')}</Button>
              </div>
            </form>
          ) : (
            <Button variant="destructive" className="mt-3" onClick={() => setCancelOpen(true)}>{t('manage.cancelCompetition')}</Button>
          )
        )}

        <h2 className="mb-3 mt-6 text-xl font-bold">{t('manage.betsReceived')}</h2>
        {bets.length === 0 && <p className="text-sm text-muted">{t('manage.noneYet')}</p>}
        {bets.length > 0 && (
          <ul className="m-0 list-none rounded-[20px] bg-surface px-4 py-1">
            {bets.slice(0, 20).map((bet, i, arr) => (
              <li key={bet.id} className={`flex items-center gap-3 py-3 ${i < arr.length - 1 ? 'border-b border-line' : ''}`}>
                <div className="min-w-0 flex-1">
                  <p className="m-0 text-sm font-semibold">{bet.better.fullName}</p>
                  <p className="mb-0 mt-0.5 text-xs text-muted">{bet.betOption.label} · {bet.betCode}</p>
                </div>
                <strong className="shrink-0 text-sm tabular-nums">{naira(bet.stake)}</strong>
              </li>
            ))}
          </ul>
        )}
      </Page>
      <BottomNav role="BOARDMAN" />
    </>
  );
}
