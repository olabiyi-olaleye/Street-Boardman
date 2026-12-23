import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import IdVerification from './IdVerification';
import { api } from '../api/client';

vi.mock('../api/client', () => ({ api: { post: vi.fn() } }));
const auth = { user: { kycTier: 'TIER_0' }, refresh: vi.fn() };
vi.mock('../context/AuthContext', () => ({ useAuth: () => auth }));

beforeEach(() => {
  vi.clearAllMocks();
  auth.user = { kycTier: 'TIER_0' };
});

const fill = (value) => fireEvent.change(screen.getByLabelText('Your BVN (11 digits)'), { target: { value } });

describe('ID verification card (FEAT-076)', () => {
  it('sends the chosen ID type and digits, then reloads the user so withdrawals unlock', async () => {
    api.post.mockResolvedValue({ matched: true, underage: false, kycTier: 'TIER_1' });
    render(<MemoryRouter><IdVerification /></MemoryRouter>);

    expect(screen.getByText('Not verified')).toBeInTheDocument();
    fireEvent.click(screen.getByLabelText('NIN'));
    fireEvent.change(screen.getByLabelText('Your NIN (11 digits)'), { target: { value: '123-4567 8901' } });
    fireEvent.click(screen.getByRole('button', { name: 'Verify my ID' }));

    await waitFor(() => expect(api.post).toHaveBeenCalledWith('/users/me/kyc/verify', { idType: 'NIN', value: '12345678901' }));
    expect(auth.refresh).toHaveBeenCalled();
  });

  it('keeps the button off until there are 11 digits', () => {
    render(<MemoryRouter><IdVerification /></MemoryRouter>);
    fill('1234');
    expect(screen.getByRole('button', { name: 'Verify my ID' })).toBeDisabled();
  });

  it('says why when the number does not match or belongs to a minor', async () => {
    api.post.mockResolvedValueOnce({ matched: false, underage: false, kycTier: 'TIER_0' });
    render(<MemoryRouter><IdVerification /></MemoryRouter>);
    fill('00000000000');
    fireEvent.click(screen.getByRole('button', { name: 'Verify my ID' }));
    expect(await screen.findByRole('alert')).toHaveTextContent("couldn't match");

    api.post.mockResolvedValueOnce({ matched: true, underage: true, kycTier: 'TIER_0' });
    fill('22222222222');
    fireEvent.click(screen.getByRole('button', { name: 'Verify my ID' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('under 18');
    expect(auth.refresh).not.toHaveBeenCalled();
  });

  it('shows only the verified state once the user is TIER_1', () => {
    auth.user = { kycTier: 'TIER_1' };
    render(<MemoryRouter><IdVerification /></MemoryRouter>);
    expect(screen.getByText('Verified')).toBeInTheDocument();
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });
});
