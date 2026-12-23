import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import Reports from './Reports';
import Bets from './Bets';
import { api } from '../../api/client';

vi.mock('../../api/client', () => ({ api: { get: vi.fn() } }));
vi.mock('../../context/AuthContext', () => ({ useAuth: () => ({ logout: vi.fn() }) }));

const report = {
  deposits: { count: 4, total: '40000.00' },
  withdrawals: { paidCount: 1, paidTotal: '5000.00', failedCount: 0, outstandingCount: 2, outstandingTotal: '3000.00' },
  betting: { bets: 12, staked: '24000.00', uniqueBettors: 6 },
  payouts: { winnings: '20000.00', refunds: '1000.00' },
  commission: { platform: '720.00', boardmen: '1200.00' },
  manualAdjustments: '0.00',
};

beforeEach(() => vi.clearAllMocks());

describe('Admin reports (FEAT-082)', () => {
  it('shows the period summary and the payout balance check', async () => {
    api.get.mockImplementation((p) => Promise.resolve(p.startsWith('/admin/reports')
      ? { report }
      : { float: { live: false, owedNgn: 3000, balanceNgn: null, thresholdNgn: 50000, low: false } }));
    render(<MemoryRouter><Reports /></MemoryRouter>);

    expect(await screen.findByText('₦720')).toBeInTheDocument();
    expect(screen.getByText('Staked (12 bets)')).toBeInTheDocument();
    expect(screen.getByText(/Demo mode/)).toBeInTheDocument();
    expect(screen.getByText('2 withdrawals waiting.')).toBeInTheDocument();
    expect(api.get.mock.calls[0][0]).toMatch(/^\/admin\/reports\/summary\?from=\d{4}-\d{2}-\d{2}&to=\d{4}-\d{2}-\d{2}$/);
  });
});

describe('Admin bets (FEAT-082)', () => {
  const bet = {
    id: 'b1', betCode: 'SB-000042', stake: '500', status: 'WON', placedAt: '2026-12-20T10:00:00Z',
    better: { fullName: 'Ada Obi', phone: '08022222222' },
    betOption: { label: 'Tunde', competition: { title: 'Tunde vs Seyi' } },
  };

  it('filters by status, searches by code, and keeps the CSV link on the same filter', async () => {
    api.get.mockResolvedValue({ bets: [bet], page: { page: 1, pageSize: 25, total: 1 } });
    render(<MemoryRouter><Bets /></MemoryRouter>);

    expect(await screen.findByText('SB-000042')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Won' }));
    await waitFor(() => expect(api.get).toHaveBeenLastCalledWith('/admin/bets?status=WON'));
    fireEvent.change(screen.getByLabelText('Search by bet code'), { target: { value: ' SB-000042 ' } });
    fireEvent.click(screen.getByRole('button', { name: 'Search' }));
    await waitFor(() => expect(api.get).toHaveBeenLastCalledWith('/admin/bets?status=WON&q=SB-000042'));
    expect(screen.getByRole('link', { name: 'Download CSV' })).toHaveAttribute('href', '/api/admin/bets?status=WON&q=SB-000042&format=csv');
  });
});

describe('Admin reports default period', () => {
  it('starts on the 1st of this month in local time, not the UTC date', async () => {
    const tz = process.env.TZ;
    process.env.TZ = 'Africa/Lagos'; // ahead of UTC, like the pilot's admins
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date(2026, 11, 23, 0, 30));
    api.get.mockResolvedValue({ report, float: null });
    render(<MemoryRouter><Reports /></MemoryRouter>);
    expect(api.get.mock.calls[0][0]).toBe('/admin/reports/summary?from=2026-12-01&to=2026-12-24');
    vi.useRealTimers();
    process.env.TZ = tz;
  });
});
