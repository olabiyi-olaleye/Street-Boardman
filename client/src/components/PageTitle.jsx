import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';

// Every screen had the same tab title, "StreetBoardman", so screen-reader
// users and anyone with several tabs open couldn't tell pages apart
// (WCAG 2.4.2, FEAT-090). First match wins; keys live in common.json.
const TITLES = [
  [/^\/$/, 'home'],
  [/^\/login$/, 'login'],
  [/^\/forgot-pin$/, 'forgotPin'],
  [/^\/legal\/[^/]+$/, 'legal'],
  [/^\/contact$/, 'contact'],
  [/^\/register\/better$/, 'registerBetter'],
  [/^\/register\/boardman$/, 'registerBoardman'],
  [/^\/tickets\//, 'ticket'],
  [/^\/better$/, 'betterHome'],
  [/^\/better\/competitions\/[^/]+$/, 'competition'],
  [/^\/better\/competitions$/, 'competitions'],
  [/^\/better\/boardmen\//, 'boardmanProfile'],
  [/^\/better\/my-bets\/[^/]+$/, 'ticket'],
  [/^\/better\/my-bets$/, 'myBets'],
  [/^\/(better|boardman)\/wallet$/, 'wallet'],
  [/^\/better\/deposit$/, 'deposit'],
  [/^\/(better|boardman)\/withdraw$/, 'withdraw'],
  [/^\/better\/transactions$/, 'transactions'],
  [/^\/(better|boardman)\/profile$/, 'profile'],
  [/^\/better\/play-safely$/, 'playSafely'],
  [/^\/boardman$/, 'boardmanHome'],
  [/^\/boardman\/create$/, 'createCompetition'],
  [/^\/boardman\/active$/, 'activeCompetitions'],
  [/^\/boardman\/competitions\//, 'manageCompetition'],
  [/^\/boardman\/revenue$/, 'revenue'],
  [/^\/admin$/, 'adminOverview'],
  [/^\/admin\/boardmen$/, 'adminBoardmen'],
  [/^\/admin\/competitions$/, 'adminCompetitions'],
  [/^\/admin\/disputes$/, 'adminDisputes'],
  [/^\/admin\/settings$/, 'adminSettings'],
  [/^\/admin\/users$/, 'adminUsers'],
  [/^\/admin\/ledger$/, 'adminLedger'],
  [/^\/admin\/audit-logs$/, 'adminAuditLogs'],
  [/^\/admin\/security$/, 'adminSecurity'],
  [/^\/admin\/pilot$/, 'adminPilot'],
  [/^\/admin\/feedback$/, 'adminFeedback'],
  [/^\/admin\/reports$/, 'adminReports'],
  [/^\/admin\/large-activity$/, 'adminLargeActivity'],
  [/^\/admin\/adjustments$/, 'adminAdjustments'],
  [/^\/admin\/bets$/, 'adminBets'],
  [/^\/admin\/withdrawals$/, 'adminWithdrawals'],
  [/^\/feedback$/, 'feedback'],
  [/^\/notifications$/, 'notifications'],
  [/^\/account\/data$/, 'yourData'],
];

export function titleKeyFor(pathname) {
  const match = TITLES.find(([pattern]) => pattern.test(pathname));
  return match ? match[1] : 'home';
}

export default function PageTitle() {
  const { pathname } = useLocation();
  const { t } = useTranslation('common');
  const key = titleKeyFor(pathname);
  useEffect(() => {
    document.title = key === 'home' ? t('titles.home') : `${t(`titles.${key}`)} · StreetBoardman`;
  }, [key, t]);
  return null;
}
