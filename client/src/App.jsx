import { lazy, Suspense } from 'react';
import { Routes, Route } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import ProtectedRoute from './components/ProtectedRoute';
import PageTitle from './components/PageTitle';

import Landing from './routes/auth/Landing';
import Login from './routes/auth/Login';
import ForgotPin from './routes/auth/ForgotPin';
import LegalPage from './routes/public/LegalPage';
import Contact from './routes/public/Contact';
import ConsentBanner from './components/ConsentBanner';
import RegisterBetter from './routes/auth/RegisterBetter';
import RegisterBoardman from './routes/auth/RegisterBoardman';
import SharedTicket from './routes/public/SharedTicket';

// Each role's screens are one lazily loaded chunk: a bettor on mobile data
// never downloads the Boardman or admin screens. Auth screens stay in the
// main bundle, since that's where everyone starts.
const fromRole = (load, name) => lazy(() => load().then((m) => ({ default: m[name] })));
const better = () => import('./routes/better');
const boardman = () => import('./routes/boardman');
const admin = () => import('./routes/admin');

const BetterHome = fromRole(better, 'BetterHome');
const Competitions = fromRole(better, 'Competitions');
const CompetitionDetail = fromRole(better, 'CompetitionDetail');
const BoardmanPublicProfile = fromRole(better, 'BoardmanPublicProfile');
const MyBets = fromRole(better, 'MyBets');
const BetTicket = fromRole(better, 'BetTicket');
const Wallet = fromRole(better, 'Wallet');
const Deposit = fromRole(better, 'Deposit');
const Withdraw = fromRole(better, 'Withdraw');
const TransactionHistory = fromRole(better, 'TransactionHistory');
const Profile = fromRole(better, 'Profile');
const PlaySafely = fromRole(better, 'PlaySafely');
const BoardmanDashboard = fromRole(boardman, 'BoardmanDashboard');
const CreateCompetition = fromRole(boardman, 'CreateCompetition');
const ActiveCompetitions = fromRole(boardman, 'ActiveCompetitions');
const CompetitionManage = fromRole(boardman, 'CompetitionManage');
const Revenue = fromRole(boardman, 'Revenue');
const BoardmanWallet = fromRole(boardman, 'BoardmanWallet');
const BoardmanWithdraw = fromRole(boardman, 'BoardmanWithdraw');
const BoardmanProfile = fromRole(boardman, 'BoardmanProfile');
const AdminOverview = fromRole(admin, 'AdminOverview');
const Boardmen = fromRole(admin, 'Boardmen');
const AdminCompetitions = fromRole(admin, 'AdminCompetitions');
const Disputes = fromRole(admin, 'Disputes');
const Settings = fromRole(admin, 'Settings');
const Users = fromRole(admin, 'Users');
const Ledger = fromRole(admin, 'Ledger');
const AuditLogs = fromRole(admin, 'AuditLogs');
const Security = fromRole(admin, 'Security');
const PilotMetrics = fromRole(admin, 'PilotMetrics');
const AdminFeedback = fromRole(admin, 'AdminFeedback');
const AdminWithdrawals = fromRole(admin, 'Withdrawals');
const Reports = fromRole(admin, 'Reports');
const LargeActivity = fromRole(admin, 'LargeActivity');
const AdminBets = fromRole(admin, 'Bets');
const Adjustments = fromRole(admin, 'Adjustments');
// Every role can send feedback (FEAT-066), so it's its own small chunk.
const Feedback = lazy(() => import('./routes/Feedback'));
const Notifications = lazy(() => import('./routes/Notifications'));
const YourData = lazy(() => import('./routes/YourData'));

export default function App() {
  const { t } = useTranslation('common');
  return (
    <Suspense fallback={<div role="status" className="px-4 py-10 text-center text-muted">{t('loading')}</div>}>
      <PageTitle />
      <ConsentBanner />
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route path="/login" element={<Login />} />
        <Route path="/forgot-pin" element={<ForgotPin />} />
        <Route path="/register/better" element={<RegisterBetter />} />
        <Route path="/register/boardman" element={<RegisterBoardman />} />
        <Route path="/tickets/:token" element={<SharedTicket />} />
        <Route path="/legal/:doc" element={<LegalPage />} />
        <Route path="/contact" element={<Contact />} />

        <Route path="/better" element={<ProtectedRoute role="BETTER"><BetterHome /></ProtectedRoute>} />
        <Route path="/better/competitions" element={<ProtectedRoute role="BETTER"><Competitions /></ProtectedRoute>} />
        <Route path="/better/competitions/:id" element={<ProtectedRoute role="BETTER"><CompetitionDetail /></ProtectedRoute>} />
        <Route path="/better/boardmen/:id" element={<ProtectedRoute role="BETTER"><BoardmanPublicProfile /></ProtectedRoute>} />
        <Route path="/better/my-bets" element={<ProtectedRoute role="BETTER"><MyBets /></ProtectedRoute>} />
        <Route path="/better/my-bets/:betCode" element={<ProtectedRoute role="BETTER"><BetTicket /></ProtectedRoute>} />
        <Route path="/better/wallet" element={<ProtectedRoute role="BETTER"><Wallet /></ProtectedRoute>} />
        <Route path="/better/deposit" element={<ProtectedRoute role="BETTER"><Deposit /></ProtectedRoute>} />
        <Route path="/better/withdraw" element={<ProtectedRoute role="BETTER"><Withdraw /></ProtectedRoute>} />
        <Route path="/better/transactions" element={<ProtectedRoute role="BETTER"><TransactionHistory /></ProtectedRoute>} />
        <Route path="/better/profile" element={<ProtectedRoute role="BETTER"><Profile /></ProtectedRoute>} />
        <Route path="/better/play-safely" element={<ProtectedRoute role="BETTER"><PlaySafely /></ProtectedRoute>} />

        <Route path="/boardman" element={<ProtectedRoute role="BOARDMAN"><BoardmanDashboard /></ProtectedRoute>} />
        <Route path="/boardman/create" element={<ProtectedRoute role="BOARDMAN"><CreateCompetition /></ProtectedRoute>} />
        <Route path="/boardman/active" element={<ProtectedRoute role="BOARDMAN"><ActiveCompetitions /></ProtectedRoute>} />
        <Route path="/boardman/competitions/:id" element={<ProtectedRoute role="BOARDMAN"><CompetitionManage /></ProtectedRoute>} />
        <Route path="/boardman/revenue" element={<ProtectedRoute role="BOARDMAN"><Revenue /></ProtectedRoute>} />
        <Route path="/boardman/wallet" element={<ProtectedRoute role="BOARDMAN"><BoardmanWallet /></ProtectedRoute>} />
        <Route path="/boardman/withdraw" element={<ProtectedRoute role="BOARDMAN"><BoardmanWithdraw /></ProtectedRoute>} />
        <Route path="/boardman/profile" element={<ProtectedRoute role="BOARDMAN"><BoardmanProfile /></ProtectedRoute>} />

        <Route path="/admin" element={<ProtectedRoute role="ADMIN"><AdminOverview /></ProtectedRoute>} />
        <Route path="/admin/boardmen" element={<ProtectedRoute role="ADMIN"><Boardmen /></ProtectedRoute>} />
        <Route path="/admin/competitions" element={<ProtectedRoute role="ADMIN"><AdminCompetitions /></ProtectedRoute>} />
        <Route path="/admin/disputes" element={<ProtectedRoute role="ADMIN"><Disputes /></ProtectedRoute>} />
        <Route path="/admin/settings" element={<ProtectedRoute role="ADMIN"><Settings /></ProtectedRoute>} />
        <Route path="/admin/users" element={<ProtectedRoute role="ADMIN"><Users /></ProtectedRoute>} />
        <Route path="/admin/ledger" element={<ProtectedRoute role="ADMIN"><Ledger /></ProtectedRoute>} />
        <Route path="/admin/audit-logs" element={<ProtectedRoute role="ADMIN"><AuditLogs /></ProtectedRoute>} />
        <Route path="/admin/security" element={<ProtectedRoute role="ADMIN"><Security /></ProtectedRoute>} />
        <Route path="/admin/pilot" element={<ProtectedRoute role="ADMIN"><PilotMetrics /></ProtectedRoute>} />
        <Route path="/admin/feedback" element={<ProtectedRoute role="ADMIN"><AdminFeedback /></ProtectedRoute>} />
        <Route path="/admin/reports" element={<ProtectedRoute role="ADMIN"><Reports /></ProtectedRoute>} />
        <Route path="/admin/large-activity" element={<ProtectedRoute role="ADMIN"><LargeActivity /></ProtectedRoute>} />
        <Route path="/admin/adjustments" element={<ProtectedRoute role="ADMIN"><Adjustments /></ProtectedRoute>} />
        <Route path="/admin/bets" element={<ProtectedRoute role="ADMIN"><AdminBets /></ProtectedRoute>} />
        <Route path="/admin/withdrawals" element={<ProtectedRoute role="ADMIN"><AdminWithdrawals /></ProtectedRoute>} />

        <Route path="/feedback" element={<ProtectedRoute><Feedback /></ProtectedRoute>} />
        <Route path="/notifications" element={<ProtectedRoute><Notifications /></ProtectedRoute>} />
        <Route path="/account/data" element={<ProtectedRoute><YourData /></ProtectedRoute>} />

        <Route path="*" element={<Landing />} />
      </Routes>
    </Suspense>
  );
}
