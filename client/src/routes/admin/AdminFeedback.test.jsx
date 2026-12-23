import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import AdminFeedback from './AdminFeedback';
import { api } from '../../api/client';

vi.mock('../../api/client', () => ({
  api: { get: vi.fn() },
}));

vi.mock('../../context/AuthContext', () => ({
  useAuth: () => ({ logout: vi.fn() }),
}));

const row = {
  id: 'f1',
  role: 'BETTER',
  page: '/better/wallet',
  message: 'Deposit button hidden on my phone',
  createdAt: '2026-12-22T12:00:00.000Z',
  user: { fullName: 'Ada Better', phone: '08022222222' },
};

beforeEach(() => {
  vi.clearAllMocks();
});

describe('AdminFeedback (FEAT-066)', () => {
  it('lists feedback with who sent it and from which screen', async () => {
    api.get.mockResolvedValueOnce({ feedback: [row], page: { page: 1, pageSize: 100, total: 1 } });
    render(<MemoryRouter><AdminFeedback /></MemoryRouter>);

    expect(await screen.findByText('Deposit button hidden on my phone')).toBeInTheDocument();
    expect(screen.getByText('Betters on /better/wallet')).toBeInTheDocument();
    expect(screen.getByText(/Ada Better · 08022222222/)).toBeInTheDocument();
    expect(api.get).toHaveBeenCalledWith('/admin/feedback');
  });

  it('filters by role and keeps the CSV link in step with the filter', async () => {
    api.get.mockResolvedValue({ feedback: [], page: { page: 1, pageSize: 100, total: 0 } });
    render(<MemoryRouter><AdminFeedback /></MemoryRouter>);
    expect(await screen.findByText('No feedback yet.')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Download CSV' })).toHaveAttribute('href', '/api/admin/feedback?format=csv');

    const filter = screen.getByRole('group', { name: 'Show feedback from' });
    expect(within(filter).getByRole('button', { name: 'All' })).toHaveAttribute('aria-pressed', 'true');
    fireEvent.click(within(filter).getByRole('button', { name: 'Boardmen' }));
    expect(within(filter).getByRole('button', { name: 'Boardmen' })).toHaveAttribute('aria-pressed', 'true');
    await waitFor(() => expect(api.get).toHaveBeenLastCalledWith('/admin/feedback?role=BOARDMAN'));
    expect(screen.getByRole('link', { name: 'Download CSV' })).toHaveAttribute('href', '/api/admin/feedback?format=csv&role=BOARDMAN');
  });

  it('narrows the loaded messages by a search, and says when nothing matches (FEAT-072)', async () => {
    const other = { ...row, id: 'f2', message: 'Love the new ticket', page: '/better/bets' };
    api.get.mockResolvedValueOnce({ feedback: [row, other], page: { page: 1, pageSize: 100, total: 2 } });
    render(<MemoryRouter><AdminFeedback /></MemoryRouter>);
    await screen.findByText('Love the new ticket');

    fireEvent.change(screen.getByLabelText('Search feedback'), { target: { value: 'deposit' } });
    expect(screen.getByText('Deposit button hidden on my phone')).toBeInTheDocument();
    expect(screen.queryByText('Love the new ticket')).not.toBeInTheDocument();

    fireEvent.change(screen.getByLabelText('Search feedback'), { target: { value: 'nothing like this' } });
    expect(screen.getByText('No feedback matches that search.')).toBeInTheDocument();
    expect(api.get).toHaveBeenCalledTimes(1);
  });
});
