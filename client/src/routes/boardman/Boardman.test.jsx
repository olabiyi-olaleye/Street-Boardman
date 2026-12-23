import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import ActiveCompetitions from './ActiveCompetitions';
import CompetitionManage from './CompetitionManage';
import { groupOf } from '../../components/BoardmanCompCard';
import { api } from '../../api/client';

vi.mock('../../api/client', () => ({ api: { get: vi.fn(), patch: vi.fn(), post: vi.fn() } }));
vi.mock('../../context/AuthContext', () => ({ useAuth: () => ({ logout: vi.fn() }) }));

const past = new Date(Date.now() - 3600e3).toISOString();
const future = new Date(Date.now() + 3600e3).toISOString();
const comp = (id, status, bettingDeadline = future) => ({
  id, title: `Comp ${id}`, status, bettingDeadline, category: 'FOOTBALL',
  betOptions: [{ id: `${id}a`, label: 'Home' }, { id: `${id}b`, label: 'Away' }],
});

beforeEach(() => {
  vi.clearAllMocks();
  api.get.mockResolvedValue({});
});

describe('Boardman grouping (FEAT-070)', () => {
  it('puts only the steps the Boardman must take under "needs you"', () => {
    expect(groupOf(comp('1', 'BETTING_CLOSED'))).toBe('needs');
    expect(groupOf(comp('2', 'BETTING_OPEN', past))).toBe('needs');
    expect(groupOf(comp('3', 'BETTING_OPEN', future))).toBe('waiting');
    expect(groupOf(comp('4', 'PENDING_CONFIRMATION'))).toBe('waiting');
    expect(groupOf(comp('5', 'DISPUTED'))).toBe('waiting');
    expect(groupOf(comp('6', 'COMPLETED'))).toBe('finished');
    expect(groupOf(comp('7', 'CANCELLED_REFUNDED'))).toBe('finished');
  });

  it('opens on "Needs you" and switches tabs', async () => {
    api.get.mockResolvedValueOnce({ competitions: [comp('1', 'BETTING_CLOSED'), comp('2', 'COMPLETED')] });
    render(<MemoryRouter><ActiveCompetitions /></MemoryRouter>);

    expect(await screen.findByText('Comp 1')).toBeInTheDocument();
    expect(screen.getByText('Submit the result')).toBeInTheDocument();
    expect(screen.queryByText('Comp 2')).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Finished (1)' }));
    expect(screen.getByText('Comp 2')).toBeInTheDocument();
  });
});

describe('CompetitionManage (FEAT-070)', () => {
  it('asks once more before closing betting, since it cannot be undone', async () => {
    api.get.mockImplementation((url) => Promise.resolve(url.endsWith('/bets') ? { bets: [] } : { competition: comp('1', 'BETTING_OPEN') }));
    api.patch.mockResolvedValue({});
    render(
      <MemoryRouter initialEntries={['/boardman/competitions/1']}>
        <Routes><Route path="/boardman/competitions/:id" element={<CompetitionManage />} /></Routes>
      </MemoryRouter>
    );

    fireEvent.click(await screen.findByRole('button', { name: 'Close Betting' }));
    expect(api.patch).not.toHaveBeenCalled();
    expect(screen.getByText(/can't be undone/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Close Betting' }));
    expect(api.patch).toHaveBeenCalledWith('/competitions/1/close-betting');
  });
});

describe('Boardman cancels a competition (FEAT-079)', () => {
  const renderManage = (status) => {
    api.get.mockImplementation((url) => Promise.resolve(url.endsWith('/bets') ? { bets: [] } : { competition: comp('1', status) }));
    return render(
      <MemoryRouter initialEntries={['/boardman/competitions/1']}>
        <Routes><Route path="/boardman/competitions/:id" element={<CompetitionManage />} /></Routes>
      </MemoryRouter>
    );
  };

  it('needs a reason and a second tap, then refunds', async () => {
    api.post.mockResolvedValue({ refundedBets: 3 });
    renderManage('BETTING_CLOSED');

    fireEvent.click(await screen.findByRole('button', { name: 'Cancel competition' }));
    expect(api.post).not.toHaveBeenCalled();
    const confirm = screen.getByRole('button', { name: 'Cancel & Refund' });
    expect(confirm).toBeDisabled();
    fireEvent.change(screen.getByLabelText('Tell your Betters why'), { target: { value: ' Match called off ' } });
    fireEvent.click(confirm);

    await waitFor(() => expect(api.post).toHaveBeenCalledWith('/competitions/1/cancel', { reason: 'Match called off' }));
    expect(await screen.findByRole('status')).toHaveTextContent('3 bets refunded');
  });

  it('is not offered once a result is in (that is a dispute)', async () => {
    renderManage('PENDING_CONFIRMATION');
    await screen.findByText('Comp 1');
    expect(screen.queryByRole('button', { name: 'Cancel competition' })).not.toBeInTheDocument();
  });
});
