import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import Withdrawals from './Withdrawals';
import { api } from '../../api/client';

vi.mock('../../api/client', () => ({ api: { get: vi.fn(), patch: vi.fn() } }));
vi.mock('../../context/AuthContext', () => ({ useAuth: () => ({ logout: vi.fn() }) }));

const pending = {
  id: 'w1',
  amount: '5000',
  status: 'PENDING',
  requestedAt: '2026-12-20T10:00:00Z',
  user: { fullName: 'Ada Obi', phone: '08022222222' },
  destination: { bankName: 'GTBank', accountNumber: '0123456789', accountName: 'Ada Obi' },
};

beforeEach(() => {
  vi.clearAllMocks();
  api.get.mockResolvedValue({ withdrawals: [pending], page: { page: 1, pageSize: 50, total: 1 } });
  api.patch.mockResolvedValue({});
});

const renderPage = () => render(<MemoryRouter><Withdrawals /></MemoryRouter>);

describe('Admin withdrawals (FEAT-077)', () => {
  it('lists waiting requests with the bank details to check', async () => {
    renderPage();
    const card = await screen.findByTestId('withdrawal-card');
    expect(api.get).toHaveBeenCalledWith('/admin/withdrawals?status=PENDING');
    expect(within(card).getByText('₦5,000')).toBeInTheDocument();
    expect(within(card).getByText('0123456789')).toBeInTheDocument();
  });

  it('pays a request and reloads', async () => {
    renderPage();
    fireEvent.click(await screen.findByRole('button', { name: 'Pay now' }));
    await waitFor(() => expect(api.patch).toHaveBeenCalledWith('/admin/withdrawals/w1/process', undefined));
    expect(api.get).toHaveBeenCalledTimes(2);
  });

  it('needs a reason before rejecting, and sends it', async () => {
    renderPage();
    const reject = await screen.findByRole('button', { name: 'Reject & Refund' });
    expect(reject).toBeDisabled();
    fireEvent.change(screen.getByLabelText('Reason for rejecting'), { target: { value: '  Name does not match  ' } });
    fireEvent.click(reject);
    await waitFor(() => expect(api.patch).toHaveBeenCalledWith('/admin/withdrawals/w1/reject', { reason: 'Name does not match' }));
  });

  it('can show every request, not just waiting ones', async () => {
    renderPage();
    await screen.findByTestId('withdrawal-card');
    fireEvent.click(screen.getByRole('button', { name: 'All' }));
    await waitFor(() => expect(api.get).toHaveBeenLastCalledWith('/admin/withdrawals'));
  });
});
