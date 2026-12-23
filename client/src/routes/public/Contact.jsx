import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { BackLink } from '../../components/AuthFrame';
import SiteFooter from '../../components/SiteFooter';
import { usePublicInfo } from '../../lib/usePublicInfo';

// Contact page (FEAT-103), built only from the business details staff have
// entered in Settings. Feedback is always offered, since it works today.
export default function Contact() {
  const { t } = useTranslation('common');
  const info = usePublicInfo();
  const b = info?.business || {};
  const rows = [
    ['businessName', b.businessName],
    ['businessRcNumber', b.businessRcNumber],
    ['businessLicence', b.businessLicence],
    ['businessAddress', b.businessAddress],
    ['businessEmail', b.businessEmail && <a href={`mailto:${b.businessEmail}`} className="font-semibold">{b.businessEmail}</a>],
    ['businessPhone', b.businessPhone && <a href={`tel:${b.businessPhone.replace(/[\s-]/g, '')}`} className="font-semibold">{b.businessPhone}</a>],
  ].filter(([, v]) => v);

  return (
    <main className="min-h-dvh bg-bg px-4 pb-8 pt-5 text-ink">
      <div className="mx-auto flex max-w-[720px] flex-col gap-4">
        <BackLink to="/" label={t('legal.back')} />
        <h1 className="m-0 text-[28px] font-extrabold tracking-tight">{t('contact.title')}</h1>
        <p className="m-0 rounded-2xl bg-surface px-4 py-3.5 text-base leading-relaxed">
          {t('contact.feedback')} <Link to="/feedback" className="font-semibold">{t('legal.contactFeedback')}</Link>
        </p>
        {rows.length > 0 ? (
          <dl className="m-0 flex flex-col gap-3 rounded-2xl bg-surface px-4 py-3.5">
            {rows.map(([key, value]) => (
              <div key={key}>
                <dt className="text-sm text-muted">{t(`contact.fields.${key}`)}</dt>
                <dd className="m-0 whitespace-pre-line text-base">{value}</dd>
              </div>
            ))}
          </dl>
        ) : (
          info && <p className="m-0 text-sm text-muted">{t('contact.none')}</p>
        )}
        <SiteFooter />
      </div>
    </main>
  );
}
