import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { InkScreen } from '../../components/AuthFrame';
import { Icon } from '../../components/icons';
import SiteFooter from '../../components/SiteFooter';

// FEAT-068: the front door. One lime choice (bet), one outline choice
// (run a board), and the trust line up front — the promise that the platform,
// not the Boardman, holds the money is the reason to use this over the
// physical board.
function RoleChoice({ to, title, hint, money }) {
  return (
    <Link
      to={to}
      className={
        money
          ? 'flex min-h-16 items-center justify-between gap-3 rounded-[18px] bg-lime px-[18px] py-3 text-ink no-underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime'
          : 'flex min-h-16 items-center justify-between gap-3 rounded-[18px] border-[1.5px] border-on-ink/35 px-[18px] py-3 text-on-ink no-underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime'
      }
    >
      <span className="flex flex-col">
        <strong className="text-[17px]">{title}</strong>
        <span className={money ? 'text-[13px]' : 'text-[13px] text-on-ink-muted'}>{hint}</span>
      </span>
      <Icon name="next" size={22} strokeWidth={2.4} />
    </Link>
  );
}

export default function Landing() {
  const { t } = useTranslation('auth');
  return (
    <InkScreen glow={false}>
      <svg aria-hidden="true" viewBox="0 0 420 360" className="pointer-events-none absolute left-0 top-28 w-full max-w-[420px]">
        <rect x="40" y="20" width="340" height="250" rx="36" fill="none" stroke="#1E4A37" strokeWidth="14" />
        <path d="M110 80v130M170 80v130M230 80v130M290 80v130" stroke="#1E4A37" strokeWidth="14" strokeLinecap="round" />
        <path d="M80 190L330 100" stroke="#C8F169" strokeWidth="16" strokeLinecap="round" />
        <path d="M130 270l-22 50M290 270l22 50" stroke="#1E4A37" strokeWidth="14" strokeLinecap="round" />
      </svg>

      <div className="relative mt-auto flex flex-col gap-3.5 pt-72">
        <h1 className="m-0 text-[44px] font-extrabold leading-[0.98] tracking-[-0.035em]">{t('landing.headline')}</h1>
        <p className="m-0 text-base leading-normal text-on-ink-muted">{t('landing.tagline')}</p>
      </div>

      <div className="relative mt-2 flex flex-col gap-2.5">
        <RoleChoice to="/register/better" title={t('landing.betterCta')} hint={t('landing.betterHint')} money />
        <RoleChoice to="/register/boardman" title={t('landing.boardmanCta')} hint={t('landing.boardmanHint')} />
        <p className="mb-0 mt-2 text-center text-sm text-on-ink-muted">
          {t('landing.haveAccount')}{' '}
          <Link to="/login" className="font-semibold text-lime">{t('landing.loginLink')}</Link>
        </p>
      </div>
      <div className="relative"><SiteFooter onInk /></div>
    </InkScreen>
  );
}
