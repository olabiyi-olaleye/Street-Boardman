import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import PinUpgrade from './PinUpgrade';
import { api } from '../api/client';

const auth = { user: null, refresh: vi.fn() };
vi.mock('../api/client', () => ({ api: { post: vi.fn() } }));
vi.mock('../context/AuthContext', () => ({ useAuth: () => auth }));

beforeEach(() => vi.clearAllMocks());

// FEAT-099: shown only to users whose PIN is shorter than 6 digits.
describe('PinUpgrade', () => {
  it('stays hidden for users with a 6-digit PIN', () => {
    auth.user = { pinUpgradeSuggested: false };
    const { container } = render(<PinUpgrade />);
    expect(container).toBeEmptyDOMElement();
  });

  it('changes a short PIN to 6 digits', async () => {
    auth.user = { pinUpgradeSuggested: true };
    api.post.mockResolvedValue({});
    render(<PinUpgrade />);
    expect(screen.getByRole('heading', { name: 'Make your PIN 6 digits' })).toBeInTheDocument();
    const next = screen.getByLabelText('New 6-digit PIN');
    expect(next).toHaveAttribute('pattern', '\\d{6}');
    fireEvent.change(screen.getByLabelText('Current PIN'), { target: { value: '4321' } });
    fireEvent.change(next, { target: { value: '987654' } });
    fireEvent.click(screen.getByRole('button', { name: 'Change PIN' }));
    expect(await screen.findByRole('status')).toHaveTextContent('Your PIN is changed.');
    expect(api.post).toHaveBeenCalledWith('/auth/password', { currentPassword: '4321', newPassword: '987654' });
    expect(auth.refresh).toHaveBeenCalled();
  });

  it('shows the server error against the right field', async () => {
    auth.user = { pinUpgradeSuggested: true };
    api.post.mockRejectedValue(Object.assign(new Error('Incorrect PIN'), { fields: [] }));
    render(<PinUpgrade />);
    fireEvent.change(screen.getByLabelText('Current PIN'), { target: { value: '0000' } });
    fireEvent.change(screen.getByLabelText('New 6-digit PIN'), { target: { value: '987654' } });
    fireEvent.click(screen.getByRole('button', { name: 'Change PIN' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Incorrect PIN');
  });
});
