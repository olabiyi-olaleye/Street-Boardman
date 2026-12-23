import { Link, useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { BackLink } from '../../components/AuthFrame';
import { LEGAL_DOCS } from '../../legal';
import SiteFooter from '../../components/SiteFooter';

// Public legal pages (FEAT-101), read from client/src/legal/. Until a
// document has approved text the page says so instead of showing
// placeholder wording that could be mistaken for the real terms.
export default function LegalPage() {
  const { t } = useTranslation('common');
  const { doc } = useParams();
  const content = LEGAL_DOCS[doc];

  return (
    <main className="min-h-dvh bg-bg px-4 pb-12 pt-5 text-ink">
      <div className="mx-auto flex max-w-[720px] flex-col gap-4">
        <BackLink to="/" label={t('legal.back')} />
        {!content ? (
          <>
            <h1 className="m-0 text-[28px] font-extrabold tracking-tight">{t('legal.notFound')}</h1>
            <Link to="/" className="font-semibold">{t('legal.home')}</Link>
          </>
        ) : (
          <article className="flex flex-col gap-4">
            <h1 className="m-0 text-[28px] font-extrabold tracking-tight">{content.title}</h1>
            {content.status === 'draft' && (
              <p className="m-0 rounded-2xl border border-dashed border-ink/40 px-4 py-3 text-sm font-semibold" role="note">{content.draftLabel || t('legal.draft')}</p>
            )}
            {content.updated && <p className="m-0 text-sm text-muted">{t('legal.updated', { date: content.updated })}</p>}
            {content.status === 'pending' ? (
              <p className="m-0 rounded-2xl bg-surface px-4 py-3.5 text-base leading-relaxed">
                {t('legal.pending')} <Link to="/feedback" className="font-semibold">{t('legal.contactFeedback')}</Link>
              </p>
            ) : (
              content.sections.map((s) => (
                <section key={s.heading} className="flex flex-col gap-2">
                  <h2 className="m-0 text-lg font-bold">{s.heading}</h2>
                  {s.paragraphs.map((p) => <p key={p} className="m-0 text-base leading-relaxed">{p}</p>)}
                </section>
              ))
            )}
          </article>
        )}
        <SiteFooter />
      </div>
    </main>
  );
}
