import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, within, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import Disputes from './Disputes';
import Users from './Users';
import { api } from '../../api/client';

vi.mock('../../api/client', () => ({ api: { get: vi.fn(), patch: vi.fn() } }));
vi.mock('../../context/AuthContext', () => ({ useAuth: () => ({ logout: vi.fn() }) }));

beforeEach(() => vi.clearAllMocks());

describe('Admin screens (FEAT-071)', () => {
  it('shows each open dispute as a decision with what each outcome does', async () => {
    api.get.mockResolvedValue({
      disputes: [{ id: 'd1', status: 'OPEN', reason: 'Score was 3-5 not 5-3', competition: { title: 'Tunde vs Seyi' }, raisedByUser: { fullName: 'Ada', phone: '0802' } }],
    });
    api.patch.mockResolvedValue({});
    render(<MemoryRouter><Disputes /></MemoryRouter>);

    const card = await screen.findByTestId('dispute-card');
    expect(within(card).getByText('Score was 3-5 not 5-3')).toBeInTheDocument();
    expect(within(card).getByText(/every stake is refunded/)).toBeInTheDocument();
    fireEvent.click(within(card).getByRole('button', { name: 'Cancel & Refund' }));
    expect(api.patch).toHaveBeenCalledWith('/admin/disputes/d1/resolve', { action: 'CANCEL' });
  });

  it('lists users in a table with readable role and status', async () => {
    api.get.mockResolvedValue({ users: [{ id: 'u1', fullName: 'Ada Better', phone: '0802', role: 'BETTER', status: 'SUSPENDED' }] });
    render(<MemoryRouter><Users /></MemoryRouter>);

    const row = (await screen.findByText('Ada Better')).closest('tr');
    expect(within(row).getByText('Better')).toBeInTheDocument();
    expect(within(row).getByText('Suspended')).toBeInTheDocument();
    expect(within(row).getByRole('button', { name: 'Reactivate' })).toBeInTheDocument();
    expect(screen.getAllByRole('columnheader').map((th) => th.textContent)).toEqual(['Name', 'Phone', 'Role', 'Status', 'Action']);
  });
});
