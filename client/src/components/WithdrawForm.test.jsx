import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import WithdrawForm from './WithdrawForm';
import { api } from '../api/client';

vi.mock('../api/client', () => ({ api: { get: vi.fn(), post: vi.fn() } }));
const auth = { user: { kycTier: 'TIER_1' } };
vi.mock('../context/AuthContext', () => ({ useAuth: () => auth }));

const history = [
  { id: 'w1', amount: '1500', status: 'PENDING', requestedAt: '2026-12-20T10:00:00Z', destination: { bankName: 'GTBank' } },
  { id: 'w2', amount: '700', status: 'REJECTED', requestedAt: '2026-12-19T10:00:00Z', destination: { bankName: 'Opay' } },
];

beforeEach(() => {
  vi.clearAllMocks();
  auth.user = { kycTier: 'TIER_1' };
  api.get.mockImplementation((path) =>
    Promise.resolve(path === '/wallet/me' ? { wallet: { balance: '20000' } } : { withdrawals: history })
  );
});

const renderForm = () => render(<MemoryRouter><WithdrawForm profilePath="/better/profile" /></MemoryRouter>);

describe('Withdraw form (FEAT-077)', () => {
  it('shows the balance and past requests with readable statuses', async () => {
    renderForm();
    expect(await screen.findByText('₦20,000')).toBeInTheDocument();
    expect(screen.getByText('Waiting for review')).toBeInTheDocument();
    expect(screen.getByText('Rejected · refunded')).toBeInTheDocument();
  });

  it('sends amount, PIN and bank details, then clears the PIN and reloads the list', async () => {
    api.post.mockResolvedValue({ withdrawal: { id: 'w3' } });
    renderForm();
    fireEvent.change(screen.getByLabelText('Amount (₦)'), { target: { value: '2500' } });
    fireEvent.change(screen.getByLabelText('Bank name'), { target: { value: 'Access' } });
    fireEvent.change(screen.getByLabelText('Account number'), { target: { value: '0123456789' } });
    fireEvent.change(screen.getByLabelText('Account name'), { target: { value: 'Ada Obi' } });
    fireEvent.change(screen.getByLabelText('Your PIN'), { target: { value: '1234' } });
    fireEvent.click(screen.getByRole('button', { name: 'Request Withdrawal' }));

    await waitFor(() => expect(api.post).toHaveBeenCalledWith('/withdrawals', {
      amount: 2500,
      pin: '1234',
      destination: { bankName: 'Access', accountNumber: '0123456789', accountName: 'Ada Obi' },
    }));
    expect(await screen.findByRole('status')).toHaveTextContent('Withdrawal requested');
    expect(screen.getByLabelText('Your PIN')).toHaveValue('');
    expect(api.get.mock.calls.filter(([p]) => p === '/withdrawals/me')).toHaveLength(2);
  });

  it('sends an unverified user to verify their ID instead of showing the form', async () => {
    auth.user = { kycTier: 'TIER_0' };
    renderForm();
    expect(await screen.findByRole('heading', { name: 'Verify your ID first' })).toBeInTheDocument();
    expect(screen.queryByLabelText('Amount (₦)')).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Verify my ID' })).toHaveAttribute('href', '/better/profile#verify-id');
  });
});
