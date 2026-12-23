import { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { Badge } from './ui/badge';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { useFieldErrors } from '../lib/useFieldErrors';

const ID_TYPES = ['BVN', 'NIN'];

// FEAT-076: withdrawals need kycTier TIER_1, which only POST
// /users/me/kyc/verify grants, and nothing in the app called it. The number
// is sent once and never shown again: the server keeps only a hash.
export default function IdVerification() {
  const { t } = useTranslation('common');
  const { user, refresh } = useAuth();
  const [idType, setIdType] = useState('BVN');
  const [value, setValue] = useState('');
  const [error, setError] = useState('');
  const fe = useFieldErrors('kyc', error);
  const [submitting, setSubmitting] = useState(false);
  const verified = user?.kycTier && user.kycTier !== 'TIER_0';
  const { hash } = useLocation();
  const sectionRef = useRef(null);

  // The withdraw page links to #verify-id; the router doesn't scroll to it.
  useEffect(() => {
    if (hash === '#verify-id') sectionRef.current?.scrollIntoView({ block: 'start' });
  }, [hash]);

  const onSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const result = await api.post('/users/me/kyc/verify', { idType, value });
      setValue('');
      if (result.underage) setError(t('kyc.underage'));
      else if (!result.matched) setError(t('kyc.noMatch'));
      else await refresh();
    } catch (err) {
      setError(err.message);
      fe.setFrom(err);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section ref={sectionRef} id="verify-id" aria-labelledby="verify-id-title" className="mb-3 rounded-[20px] bg-surface p-4">
      <div className="mb-1 flex items-center justify-between gap-3">
        <h2 id="verify-id-title" className="m-0 text-[17px] font-bold">{t('kyc.title')}</h2>
        <Badge variant={verified ? 'open' : 'pending'}>{verified ? t('kyc.verified') : t('kyc.notVerified')}</Badge>
      </div>
      {verified ? (
        <p className="m-0 text-sm leading-normal text-muted">{t('kyc.verifiedText')}</p>
      ) : (
        <form onSubmit={onSubmit}>
          <p className="mb-3 mt-0 text-sm leading-normal text-muted">{t('kyc.why')}</p>
          {error && <div id={fe.errorId} className="error-banner" role="alert">{error}</div>}
          <fieldset className="m-0 mb-3 border-0 p-0">
            <legend className="mb-2 p-0 text-[13px] font-bold">{t('kyc.typeLabel')}</legend>
            <div className="flex gap-2">
              {ID_TYPES.map((type) => (
                <label
                  key={type}
                  className="flex h-11 flex-1 cursor-pointer items-center justify-center rounded-[14px] border-[1.5px] border-border text-sm font-semibold has-[:checked]:border-ink has-[:checked]:bg-ink has-[:checked]:text-on-ink has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ink/30"
                >
                  <input type="radio" name="kyc-id-type" value={type} checked={idType === type} onChange={() => setIdType(type)} className="sr-only" />
                  {t(`kyc.${type}`)}
                </label>
              ))}
            </div>
          </fieldset>
          <div className="mb-3">
            <Label htmlFor="kyc-value">{t('kyc.numberLabel', { type: idType })}</Label>
            <Input
              id="kyc-value"
              inputMode="numeric"
              autoComplete="off"
              maxLength={11}
              pattern="\d{11}"
              placeholder="12345678901"
              value={value}
              onChange={(e) => setValue(e.target.value.replace(/\D/g, ''))}
              {...fe.invalid('value', 'kyc-value-hint')}
              required
            />
            <p id="kyc-value-hint" className="mb-0 mt-1.5 text-xs leading-snug text-muted">{t('kyc.numberHint')}</p>
          </div>
          <Button variant="primary" type="submit" disabled={submitting || value.length !== 11}>
            {submitting ? t('kyc.checking') : t('kyc.submit')}
          </Button>
        </form>
      )}
    </section>
  );
}
