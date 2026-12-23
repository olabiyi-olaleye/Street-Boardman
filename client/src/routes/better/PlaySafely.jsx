import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { api } from '../../api/client';
import TopBar from '../../components/TopBar';
import BottomNav from '../../components/BottomNav';
import { Button } from '../../components/ui/button';
import { Input, Select } from '../../components/ui/input';
import { Label } from '../../components/ui/label';
import { Page } from '../../components/ui/page';
import { naira } from '../../lib/money';

const KINDS = ['STAKE', 'DEPOSIT'];
const PERIODS = ['DAY', 'WEEK', 'MONTH'];
const EXCLUSIONS = ['7d', '30d', '6m', 'permanent'];
const card = 'mb-3 rounded-[20px] bg-surface p-4';

// FEAT-080: the server has had limits, a 24-hour break and self-exclusion
// since FEAT-059, but no screen. A licence needs Betters to be able to set
// them. Lowering a limit applies at once; raising one waits 24 hours, and
// a break or exclusion can never be shortened, by the user or by staff.
// So the last two each take a second step, and the page sits behind a
// link on the profile, away from the betting flow.
export default function PlaySafely() {
  const { t } = useTranslation('better');
  const [controls, setControls] = useState(null);
  const [kind, setKind] = useState('STAKE');
  const [period, setPeriod] = useState('DAY');
  const [amount, setAmount] = useState('');
  const [confirmBreak, setConfirmBreak] = useState(false);
  const [exclusion, setExclusion] = useState('');
  const [understood, setUnderstood] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const load = useCallback(() => api.get('/users/me/gambling-controls').then(setControls).catch((err) => setError(err.message)), []);
  useEffect(() => { load(); }, [load]);

  const run = async (fn, success) => {
    setError('');
    setMessage('');
    try {
      const result = await fn();
      setMessage(typeof success === 'function' ? success(result) : success);
      await load();
    } catch (err) {
      setError(err.message);
    }
  };

  const saveLimit = (e) => {
    e.preventDefault();
    run(() => api.put('/users/me/limits', { kind, period, amount: Number(amount) }), (r) => {
      setAmount('');
      return r.limit.pending ? t('safe.limitQueued') : t('safe.limitSaved');
    });
  };
  const removeLimit = (l) => run(() => api.put('/users/me/limits', { kind: l.kind, period: l.period, amount: null }), t('safe.limitRemoveQueued'));
  const takeBreak = () => run(() => api.post('/users/me/cooling-off'), () => { setConfirmBreak(false); return t('safe.breakStarted'); });
  const exclude = (e) => {
    e.preventDefault();
    run(() => api.post('/users/me/self-exclusion', { period: exclusion, confirm: true }), () => {
      setExclusion('');
      setUnderstood(false);
      return t('safe.excluded');
    });
  };

  const when = (d) => new Date(d).toLocaleString();
  const blocked = controls?.selfExclusion || controls?.coolingOffUntil;

  return (
    <>
      <TopBar title={t('safe.title')} back="/better/profile" />
      <Page>
        <p className="mb-4 mt-0 text-sm leading-normal text-muted">{t('safe.intro')}</p>
        {error && <div className="error-banner" role="alert">{error}</div>}
        {message && <div className="success-banner" role="status">{message}</div>}
        {blocked && (
          <p className="notice-banner">
            {controls.selfExclusion?.permanent
              ? t('safe.statusExcludedForever')
              : controls.selfExclusion
                ? t('safe.statusExcluded', { date: when(controls.selfExclusion.until) })
                : t('safe.statusBreak', { date: when(controls.coolingOffUntil) })}
          </p>
        )}

        <section className={card} aria-labelledby="limits-title">
          <h2 id="limits-title" className="mb-1 mt-0 text-[17px] font-bold">{t('safe.limitsTitle')}</h2>
          <p className="mb-3 mt-0 text-sm leading-normal text-muted">{t('safe.limitsText')}</p>
          {controls?.limits?.length > 0 && (
            <ul className="m-0 mb-4 list-none p-0">
              {controls.limits.map((l) => (
                <li key={`${l.kind}-${l.period}`} className="flex items-center justify-between gap-3 border-b border-line py-2.5 last:border-b-0">
                  <div className="min-w-0 text-sm">
                    <p className="m-0 font-semibold">{t(`safe.kind.${l.kind}`)} · {t(`safe.period.${l.period}`)}</p>
                    <p className="m-0 text-xs text-muted tabular-nums">
                      {l.amount == null ? t('safe.noLimitNow') : t('safe.used', { used: naira(l.used), limit: naira(l.amount) })}
                      {l.pending && ` · ${l.pending.amount == null ? t('safe.pendingRemove', { date: when(l.pending.effectiveAt) }) : t('safe.pendingRaise', { amount: naira(l.pending.amount), date: when(l.pending.effectiveAt) })}`}
                    </p>
                  </div>
                  {l.amount != null && !(l.pending && l.pending.amount == null) && (
                    <Button variant="secondary" size="sm" onClick={() => removeLimit(l)}>{t('safe.remove')}</Button>
                  )}
                </li>
              ))}
            </ul>
          )}
          <form onSubmit={saveLimit}>
            <div className="mb-3 grid grid-cols-2 gap-2.5">
              <div>
                <Label htmlFor="limit-kind">{t('safe.kindLabel')}</Label>
                <Select id="limit-kind" value={kind} onChange={(e) => setKind(e.target.value)}>
                  {KINDS.map((k) => <option key={k} value={k}>{t(`safe.kind.${k}`)}</option>)}
                </Select>
              </div>
              <div>
                <Label htmlFor="limit-period">{t('safe.periodLabel')}</Label>
                <Select id="limit-period" value={period} onChange={(e) => setPeriod(e.target.value)}>
                  {PERIODS.map((p) => <option key={p} value={p}>{t(`safe.period.${p}`)}</option>)}
                </Select>
              </div>
            </div>
            <div className="mb-3">
              <Label htmlFor="limit-amount">{t('safe.amountLabel')}</Label>
              <Input id="limit-amount" type="number" min="1" inputMode="numeric" value={amount} onChange={(e) => setAmount(e.target.value)} required />
            </div>
            <Button variant="primary" type="submit" className="mb-0">{t('safe.saveLimit')}</Button>
          </form>
        </section>

        <section className={card} aria-labelledby="break-title">
          <h2 id="break-title" className="mb-1 mt-0 text-[17px] font-bold">{t('safe.breakTitle')}</h2>
          <p className="mb-3 mt-0 text-sm leading-normal text-muted">{t('safe.breakText')}</p>
          {confirmBreak ? (
            <div className="grid grid-cols-[1fr_2fr] gap-2.5">
              <Button variant="secondary" className="mb-0" onClick={() => setConfirmBreak(false)}>{t('safe.notNow')}</Button>
              <Button variant="primary" className="mb-0" onClick={takeBreak}>{t('safe.breakConfirm')}</Button>
            </div>
          ) : (
            <Button variant="secondary" className="mb-0" disabled={Boolean(blocked)} onClick={() => setConfirmBreak(true)}>{t('safe.breakButton')}</Button>
          )}
        </section>

        <form className={card} onSubmit={exclude} aria-labelledby="exclude-title">
          <h2 id="exclude-title" className="mb-1 mt-0 text-[17px] font-bold">{t('safe.excludeTitle')}</h2>
          <p className="mb-3 mt-0 text-sm leading-normal text-muted">{t('safe.excludeText')}</p>
          <fieldset className="m-0 mb-3 flex flex-col gap-2 border-0 p-0">
            <legend className="mb-2 p-0 text-[13px] font-bold">{t('safe.excludeFor')}</legend>
            {EXCLUSIONS.map((p) => (
              <label key={p} className="flex cursor-pointer items-center gap-3 rounded-[14px] border-2 border-line px-3.5 py-3 has-[:checked]:border-ink">
                <input type="radio" name="exclusion" value={p} checked={exclusion === p} onChange={() => setExclusion(p)} className="size-[18px] accent-ink" />
                <span className="font-semibold">{t(`safe.exclusion.${p}`)}</span>
              </label>
            ))}
          </fieldset>
          <label className="mb-3 flex cursor-pointer items-start gap-3 text-sm leading-normal">
            <input type="checkbox" checked={understood} onChange={(e) => setUnderstood(e.target.checked)} className="mt-0.5 size-[18px] shrink-0 accent-ink" />
            {t('safe.excludeUnderstand')}
          </label>
          <Button variant="destructive" type="submit" className="mb-0" disabled={!exclusion || !understood}>{t('safe.excludeButton')}</Button>
        </form>
      </Page>
      <BottomNav role="BETTER" />
    </>
  );
}
