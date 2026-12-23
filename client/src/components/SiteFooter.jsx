import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { cn } from '../lib/utils';
import { usePublicInfo } from '../lib/usePublicInfo';

// Footer on the public screens (FEAT-103): the legal pages, Contact, and
// whatever business details staff have filled in. Nothing is shown for an
// empty field; no details are made up.
export default function SiteFooter({ onInk = false }) {
  const { t } = useTranslation('common');
  const business = usePublicInfo()?.business || {};
  const link = cn('font-semibold no-underline', onInk ? 'text-on-ink' : 'text-ink');
  const who = [business.businessName, business.businessRcNumber && t('footer.rc', { number: business.businessRcNumber })].filter(Boolean).join(' · ');

  return (
    <footer className={cn('flex flex-col gap-2 pt-6 text-center text-[13px] leading-normal', onInk ? 'text-on-ink-muted' : 'text-muted')}>
      <nav aria-label={t('footer.label')}>
        <ul className="m-0 flex list-none flex-wrap justify-center gap-x-4 gap-y-1 p-0">
          <li><Link to="/legal/terms" className={link}>{t('footer.terms')}</Link></li>
          <li><Link to="/legal/privacy" className={link}>{t('footer.privacy')}</Link></li>
          <li><Link to="/legal/responsible-gambling" className={link}>{t('footer.responsibleGambling')}</Link></li>
          <li><Link to="/legal/cookies" className={link}>{t('footer.cookies')}</Link></li>
          <li><Link to="/legal/boardman-agreement" className={link}>{t('footer.boardmanAgreement')}</Link></li>
          <li><Link to="/contact" className={link}>{t('footer.contact')}</Link></li>
        </ul>
      </nav>
      {who && <p className="m-0">{who}</p>}
      {business.businessLicence && <p className="m-0">{t('footer.licence', { licence: business.businessLicence })}</p>}
      <p className="m-0">{t('footer.adults')}</p>
    </footer>
  );
}
