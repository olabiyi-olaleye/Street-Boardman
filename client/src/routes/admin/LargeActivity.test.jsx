import { describe, it, expect, vi } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import LargeActivity, { csvHref } from './LargeActivity';
import { api } from '../../api/client';

vi.mock('../../api/client', () => ({ api: { get: vi.fn() } }));
vi.mock('../../context/AuthContext', () => ({ useAuth: () => ({ user: { id: 'me' }, logout: vi.fn() }) }));

const user = { id: 'u1', fullName: 'Ada Obi', phone: '08022222222', role: 'BETTER', kycTier: 'TIER_0' };

describe('Large activity (FEAT-098)', () => {
  it('lists large movements and daily totals with the thresholds in the headings, and offers the CSV', async () => {
    api.get.mockResolvedValue({ report: {
      thresholds: { singleTransactionNgn: 100000, dailyTotalNgn: 250000 },
      transactions: [{ id: 't1', type: 'DEPOSIT', amount: '150000.00', createdAt: '2026-12-20T10:00:00Z', user }],
      dailyTotals: [{ day: '2026-12-20', user, deposits: '150000.00', staked: '120000.00', withdrawals: '0.00', total: '270000.00' }],
    } });
    render(<MemoryRouter><LargeActivity /></MemoryRouter>);

    const single = await screen.findByRole('table', { name: 'Single movements of ₦100,000 or more' });
    expect(within(single).getByText('Ada Obi')).toBeInTheDocument();
    expect(within(single).getByText('Deposits')).toBeInTheDocument();
    const daily = screen.getByRole('table', { name: 'Daily totals of ₦250,000 or more (Lagos days)' });
    expect(within(daily).getByText('₦270,000')).toBeInTheDocument();
    expect(within(daily).getByText(/ID not verified/)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Download CSV' }).getAttribute('href')).toMatch(/^\/api\/admin\/reports\/large-activity\?format=csv&from=/);
  });

  it('encodes the dates in the CSV link', () => {
    expect(csvHref('2026-12-01', '2026-12-23')).toBe('/api/admin/reports/large-activity?format=csv&from=2026-12-01&to=2026-12-23');
    expect(csvHref('2026-12-01&format=json', 'x"><script>')).toBe(
      '/api/admin/reports/large-activity?format=csv&from=2026-12-01%26format%3Djson&to=x%22%3E%3Cscript%3E'
    );
  });

  it('says so when nothing reached the thresholds', async () => {
    api.get.mockResolvedValue({ report: { thresholds: { singleTransactionNgn: 100000, dailyTotalNgn: 250000 }, transactions: [], dailyTotals: [] } });
    render(<MemoryRouter><LargeActivity /></MemoryRouter>);
    expect(await screen.findAllByText('Nothing in this period.')).toHaveLength(2);
  });
});
