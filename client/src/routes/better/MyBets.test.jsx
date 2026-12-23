import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import MyBets from './MyBets';
import { api } from '../../api/client';

vi.mock('../../api/client', () => ({ api: { get: vi.fn() } }));
vi.mock('../../context/AuthContext', () => ({ useAuth: () => ({ logout: vi.fn() }) }));

const bet = (id, status, extra = {}) => ({
  id,
  betCode: `SB-${id}`,
  status,
  stake: '1000.00',
  potentialPayout: '1800.00',
  betOption: { label: 'Alpha', competition: { title: `Match ${id}` } },
  ...extra,
});

beforeEach(() => vi.clearAllMocks());

describe('MyBets (FEAT-069)', () => {
  it('splits open and settled bets, with counts and readable status chips', async () => {
    api.get.mockResolvedValueOnce({ bets: [bet('1', 'OPEN'), bet('2', 'WON'), bet('3', 'LOST')] });
    render(<MemoryRouter><MyBets /></MemoryRouter>);

    expect(await screen.findByText('Match 1')).toBeInTheDocument();
    expect(screen.queryByText('Match 2')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Open (1)' })).toHaveAttribute('aria-pressed', 'true');

    fireEvent.click(screen.getByRole('button', { name: 'Settled (2)' }));
    expect(screen.getByText('Match 2')).toBeInTheDocument();
    expect(screen.getByText('Match 3')).toBeInTheDocument();
    expect(screen.getByText('Won')).toBeInTheDocument();
    expect(screen.getByText('+₦1,800')).toBeInTheDocument();
    expect(screen.queryByText('WON')).not.toBeInTheDocument();
  });
});
