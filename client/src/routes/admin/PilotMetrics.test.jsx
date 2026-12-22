import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import PilotMetrics from './PilotMetrics';
import { api } from '../../api/client';

vi.mock('../../api/client', () => ({
  api: { get: vi.fn() },
}));

vi.mock('../../context/AuthContext', () => ({
  useAuth: () => ({ logout: vi.fn() }),
}));

const metrics = {
  generatedAt: '2026-12-22T12:00:00.000Z',
  betters: { signedUp: 20, deposited: 10, placedBet: 5, placedRepeatBets: 0 },
  boardmen: { applied: 3, approved: 0, createdCompetition: 0, completedCompetition: 0 },
  activity: {
    last7Days: { newBetters: 4, newBoardmen: 1, activeBetters: 2, betsPlaced: 7, competitionsCreated: 1, disputesOpened: 0 },
    last30Days: { newBetters: 20, newBoardmen: 3, activeBetters: 5, betsPlaced: 30, competitionsCreated: 2, disputesOpened: 1 },
  },
};

beforeEach(() => {
  vi.clearAllMocks();
});

describe('PilotMetrics (FEAT-064)', () => {
  it('shows each funnel step with its share of the previous step', async () => {
    api.get.mockResolvedValueOnce({ metrics });
    render(<MemoryRouter><PilotMetrics /></MemoryRouter>);

    expect(api.get).toHaveBeenCalledWith('/admin/pilot-metrics');
    const deposited = (await screen.findByText('Added money')).closest('div');
    expect(deposited).toHaveTextContent('10');
    expect(deposited).toHaveTextContent('50% of previous step');
    expect(screen.getByText('Placed a bet').closest('div')).toHaveTextContent('50% of previous step');
    // The first step has nothing before it.
    expect(screen.getByText('Signed up').closest('div')).not.toHaveTextContent('% of previous step');
  });

  it('does not divide by zero when a step is empty', async () => {
    api.get.mockResolvedValueOnce({ metrics });
    render(<MemoryRouter><PilotMetrics /></MemoryRouter>);

    const created = (await screen.findByText('Created a competition')).closest('div');
    expect(created).toHaveTextContent('0');
    expect(created).not.toHaveTextContent(/NaN|Infinity/);
  });

  it('lists activity for the last 7 and 30 days', async () => {
    api.get.mockResolvedValueOnce({ metrics });
    render(<MemoryRouter><PilotMetrics /></MemoryRouter>);

    const row = (await screen.findByRole('rowheader', { name: 'Bets placed' })).closest('tr');
    expect(within(row).getAllByRole('cell').map((c) => c.textContent)).toEqual(['7', '30']);
  });
});
