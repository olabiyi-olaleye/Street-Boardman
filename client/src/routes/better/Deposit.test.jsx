import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import Deposit from './Deposit';
import { api } from '../../api/client';

vi.mock('../../api/client', () => ({
  api: { post: vi.fn(), get: vi.fn(() => Promise.resolve({ notifications: [], unread: 0 })) },
}));
vi.mock('../../context/AuthContext', () => ({ useAuth: () => ({ user: { role: 'BETTER' }, logout: vi.fn() }) }));

// FEAT-097: past the unverified deposit total the server asks for the ID
// check; the page offers the way there instead of a dead end.
describe('Deposit', () => {
  const submit = (amount) => {
    fireEvent.change(screen.getByLabelText('Amount (₦)'), { target: { value: amount } });
    fireEvent.click(screen.getByRole('button', { name: 'Deposit' }));
  };

  it('links to ID verification when the server asks for it', async () => {
    api.post.mockRejectedValueOnce(Object.assign(new Error('Verify your ID (BVN or NIN) to deposit more than ₦50,000 in total.'), { code: 'KYC_REQUIRED', fields: [] }));
    render(<MemoryRouter><Deposit /></MemoryRouter>);
    submit('25000');
    expect(await screen.findByRole('link', { name: 'Verify my ID' })).toHaveAttribute('href', '/better/profile#verify-id');
  });

  it('shows no link for other refusals', async () => {
    api.post.mockRejectedValueOnce(Object.assign(new Error('This would go over the ₦50,000 daily deposit limit'), { code: 'PLATFORM_LIMIT', fields: [] }));
    render(<MemoryRouter><Deposit /></MemoryRouter>);
    submit('60000');
    expect(await screen.findByRole('alert')).toHaveTextContent('daily deposit limit');
    expect(screen.queryByRole('link', { name: 'Verify my ID' })).not.toBeInTheDocument();
  });
});
