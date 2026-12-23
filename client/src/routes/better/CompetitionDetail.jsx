import { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { api } from '../../api/client';
import TopBar from '../../components/TopBar';
import BottomNav from '../../components/BottomNav';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { Label } from '../../components/ui/label';
import { Page } from '../../components/ui/page';
import { cn } from '../../lib/utils';
import { categoryLabel } from '../../lib/category';
import { naira } from '../../lib/money';

// FEAT-069: quick stakes cover the common street amounts; any other amount
// still goes in the field below them.
const QUICK_STAKES = [500, 1000, 2000, 5000];

export default function CompetitionDetail() {
  const { t } = useTranslation('better');
  const { id } = useParams();
  const navigate = useNavigate();
  const [competition, setCompetition] = useState(null);
  const [selectedOptionId, setSelectedOptionId] = useState(null);
  const [stake, setStake] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  // FEAT-037: the form never submits straight to the API. Reviewing shows a
  // confirmation summary; only confirming it places the bet, so a misclick
  // on the stake field or the wrong radio can't cost a Better money.
  const [reviewing, setReviewing] = useState(false);

  const [balance, setBalance] = useState(null);

  const load = () => api.get(`/competitions/${id}`).then((d) => setCompetition(d.competition));

  useEffect(() => {
    load();
    // Shown beside the stake so a Better doesn't review a bet they can't
    // cover (FEAT-069); purely informational, the server still decides.
    api.get('/wallet/me').then((d) => setBalance(d?.wallet?.balance ?? null)).catch(() => {});
  }, [id]);

  const onReview = (e) => {
    e.preventDefault();
    setReviewing(true);
  };

  const onConfirm = async () => {
    setError('');
    setSubmitting(true);
    try {
      const { bet } = await api.post('/bets', { betOptionId: selectedOptionId, stake: Number(stake) });
      navigate(`/better/my-bets/${bet.betCode}`, { state: { placed: true } });
    } catch (err) {
      setError(err.message);
      setReviewing(false);
    } finally {
      setSubmitting(false);
    }
  };

  if (!competition) return <Page role="status">{t('common:loading')}</Page>;

  const selectedOption = competition.betOptions.find((o) => o.id === selectedOptionId);
  const bettingOpen = competition.status === 'BETTING_OPEN';
  const panel = 'mt-5 flex flex-col gap-3 rounded-[28px] bg-ink p-5 text-on-ink';

  return (
    <>
      <TopBar title={t('competitionDetail.topTitle')} back="/better/competitions" />
      <Page>
        {competition.boardman && (
          <p className="m-0 text-[13px] text-muted">
            {t('competitionDetail.runBy')}{' '}
            <Link to={`/better/boardmen/${competition.boardman.profileId}`} className="font-bold text-ink">{competition.boardman.name}</Link>
            {' '}· {competition.boardman.location}
            {competition.boardman.trustScore != null && (
              <span className="ml-1.5 inline-flex h-6 items-center rounded-lg bg-ink px-2 align-middle text-[11px] font-semibold text-on-ink">
                {t('competitionDetail.trust', { score: competition.boardman.trustScore })}
              </span>
            )}
          </p>
        )}
        <h2 className="mb-0 mt-2 text-[32px] font-extrabold leading-[1.05] tracking-[-0.03em]">{competition.title}</h2>
        <p className="mb-3 mt-1 text-sm text-muted">
          {t('competitionDetail.closes', { category: categoryLabel(t, competition.category), date: new Date(competition.bettingDeadline).toLocaleString() })}
        </p>
        {competition.description && <p className="mb-4 mt-0 text-[15px]">{competition.description}</p>}
        <div className="mb-3 flex items-center justify-between rounded-[18px] bg-surface px-4 py-3.5">
          <span className="text-[13px] text-muted">{t('competitionDetail.inPotSoFar')}</span>
          <strong className="font-display text-2xl font-extrabold tabular-nums">{naira(competition.pool.totalPool)}</strong>
        </div>
        {competition.pool.notices.map((n) => (
          <div key={n.code} className="notice-banner">{n.message}</div>
        ))}

        {error && <div className="error-banner" role="alert">{error}</div>}

        {reviewing ? (
          <section className={panel} aria-labelledby="confirm-title">
            <h2 id="confirm-title" className="m-0 text-[22px] font-extrabold">{t('competitionDetail.confirmTitle')}</h2>
            <dl className="m-0 flex flex-col gap-2 text-sm">
              <div className="flex justify-between gap-3"><dt className="text-on-ink-muted">{t('competitionDetail.competition')}</dt><dd className="m-0 text-right font-semibold">{competition.title}</dd></div>
              <div className="flex justify-between gap-3"><dt className="text-on-ink-muted">{t('competitionDetail.yourPick')}</dt><dd className="m-0 text-right font-semibold">{selectedOption?.label}</dd></div>
              <div className="flex justify-between gap-3"><dt className="text-on-ink-muted">{t('competitionDetail.stake')}</dt><dd className="m-0 text-right font-semibold tabular-nums">{naira(stake)}</dd></div>
            </dl>
            <p className="m-0 rounded-xl bg-on-ink/8 px-3 py-2.5 text-[13px] leading-snug text-on-ink-muted">{t('competitionDetail.potNotice')}</p>
            <div className="grid grid-cols-[1fr_2fr] gap-2.5">
              <Button variant="onInk" type="button" onClick={() => setReviewing(false)} disabled={submitting} className="mb-0 focus-visible:outline-lime">
                {t('competitionDetail.edit')}
              </Button>
              <Button variant="money" type="button" onClick={onConfirm} disabled={submitting} className="mb-0 focus-visible:outline-lime">
                {submitting ? t('competitionDetail.placingBet') : t('competitionDetail.confirmBet')}
              </Button>
            </div>
          </section>
        ) : (
          <form onSubmit={onReview}>
            <fieldset className="m-0 flex flex-col gap-2.5 border-0 p-0">
              <legend className="mb-2 text-[13px] font-semibold">{t('competitionDetail.chooseBet')}</legend>
              {competition.betOptions.map((opt) => {
                const odds = competition.pool.options.find((o) => o.id === opt.id);
                const pct = Math.round((odds?.share || 0) * 100);
                return (
                  <label
                    key={opt.id}
                    className="group flex cursor-pointer flex-col gap-2 rounded-[18px] border-2 border-transparent bg-surface px-4 py-3.5 has-[:checked]:border-ink has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-ink"
                  >
                    <span className="flex items-baseline justify-between gap-3">
                      <span className="flex items-center gap-2.5">
                        <input
                          type="radio"
                          name="option"
                          value={opt.id}
                          checked={selectedOptionId === opt.id}
                          onChange={() => setSelectedOptionId(opt.id)}
                          className="size-[18px] accent-ink"
                        />
                        <strong className="text-base">{opt.label}</strong>
                      </span>
                      {/* While betting is open, no confident number is shown — just
                          the share of the pot. Once closed, the rate is final. */}
                      {!bettingOpen && odds?.payoutPer100 && (
                        <span className="font-display text-[17px] font-extrabold tabular-nums">{t('competitionDetail.lockedPayoutPer100', { payout: odds.payoutPer100 })}</span>
                      )}
                    </span>
                    <span aria-hidden="true" className="block h-2 w-full rounded bg-line">
                      <span className="block h-2 rounded bg-[#b9c7be] group-has-[:checked]:bg-won" style={{ width: `${pct}%` }} />
                    </span>
                    <span className="text-xs text-muted tabular-nums">{t('competitionDetail.share', { pct, staked: naira(odds?.totalStaked ?? 0) })}</span>
                  </label>
                );
              })}
            </fieldset>

            {bettingOpen && (
              <div className={panel}>
                <div className="flex justify-between text-[13px] text-on-ink-muted">
                  <span>{t('competitionDetail.quickStake')}</span>
                  {balance != null && <span className="tabular-nums">{t('competitionDetail.balance', { amount: naira(balance) })}</span>}
                </div>
                <div className="grid grid-cols-4 gap-2">
                  {QUICK_STAKES.map((amount) => (
                    <button
                      key={amount}
                      type="button"
                      aria-pressed={Number(stake) === amount}
                      onClick={() => setStake(String(amount))}
                      className={cn(
                        'h-11 cursor-pointer rounded-xl border-[1.5px] bg-transparent text-sm font-semibold text-on-ink tabular-nums focus-visible:outline-2 focus-visible:outline-lime',
                        Number(stake) === amount ? 'border-lime' : 'border-on-ink/30'
                      )}
                    >
                      {naira(amount)}
                    </button>
                  ))}
                </div>
                <div>
                  <Label htmlFor="bet-stake" className="text-on-ink">{t('competitionDetail.stakeLabel')}</Label>
                  <Input
                    id="bet-stake"
                    type="number"
                    min="100"
                    inputMode="numeric"
                    value={stake}
                    onChange={(e) => setStake(e.target.value)}
                    placeholder={t('competitionDetail.stakePlaceholder')}
                    className="border-on-ink/30 bg-ink-2 text-on-ink placeholder:text-on-ink-muted focus:border-lime"
                    required
                  />
                </div>
                <p className="m-0 text-xs leading-snug text-on-ink-muted">{t('competitionDetail.potNotice')}</p>
                <Button variant="money" type="submit" className="mb-0 focus-visible:outline-lime" disabled={!selectedOptionId || !stake}>
                  {t('competitionDetail.reviewBet')}
                </Button>
              </div>
            )}
          </form>
        )}
      </Page>
      <BottomNav role="BETTER" />
    </>
  );
}
