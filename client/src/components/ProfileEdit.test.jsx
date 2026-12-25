import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import ProfileView from './ProfileView';
import { api } from '../api/client';

const auth = { user: null, boardmanProfile: null, refresh: vi.fn() };
vi.mock('../api/client', () => ({ api: { patch: vi.fn(), post: vi.fn(), get: vi.fn() } }));
vi.mock('../context/AuthContext', () => ({ useAuth: () => auth }));

const better = { fullName: 'Ada Better', phone: '08011112222', status: 'ACTIVE', kycTier: 'TIER_0' };
const view = (props = {}) => render(<MemoryRouter><ProfileView ns="better" {...props} /></MemoryRouter>);

beforeEach(() => {
  vi.clearAllMocks();
  auth.user = { ...better };
  auth.boardmanProfile = null;
});

// FEAT-109: an Edit button on the profile.
describe('Profile edit', () => {
  it('saves a new name, announces it, and returns focus to Edit', async () => {
    api.patch.mockResolvedValue({});
    view();
    fireEvent.click(screen.getByRole('button', { name: 'Edit' }));
    const name = screen.getByLabelText('Full name');
    expect(name).toHaveFocus();
    fireEvent.change(name, { target: { value: 'Ada Lovelace' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save changes' }));
    expect(await screen.findByRole('status')).toHaveTextContent('Your details were updated.');
    expect(api.patch).toHaveBeenCalledWith('/users/me', { fullName: 'Ada Lovelace' });
    expect(auth.refresh).toHaveBeenCalled();
    expect(screen.queryByLabelText('Full name')).not.toBeInTheDocument();
  });

  it('closes without a request when nothing changed', () => {
    view();
    fireEvent.click(screen.getByRole('button', { name: 'Edit' }));
    fireEvent.click(screen.getByRole('button', { name: 'Save changes' }));
    expect(api.patch).not.toHaveBeenCalled();
    expect(screen.getByRole('button', { name: 'Edit' })).toBeInTheDocument();
  });

  it('locks the name after ID verification and says why', () => {
    auth.user = { ...better, kycTier: 'TIER_1' };
    view();
    fireEvent.click(screen.getByRole('button', { name: 'Edit' }));
    const name = screen.getByLabelText('Full name');
    expect(name).toHaveAttribute('readonly');
    expect(name).toHaveAccessibleDescription(/matches your verified ID/);
  });

  it('lets a Boardman change their business location', async () => {
    api.patch.mockResolvedValue({});
    auth.boardmanProfile = { businessLocation: 'Lagos' };
    view({ editLocation: true });
    fireEvent.click(screen.getByRole('button', { name: 'Edit' }));
    fireEvent.change(screen.getByLabelText('Business location'), { target: { value: 'Ibadan' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save changes' }));
    await screen.findByRole('status');
    expect(api.patch).toHaveBeenCalledWith('/users/me', { businessLocation: 'Ibadan' });
  });

  it('shows the server error against the field', async () => {
    api.patch.mockRejectedValue(Object.assign(new Error('Full name is required'), { fields: ['fullName'] }));
    view();
    fireEvent.click(screen.getByRole('button', { name: 'Edit' }));
    fireEvent.change(screen.getByLabelText('Full name'), { target: { value: 'Ad' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save changes' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Full name is required');
    expect(screen.getByLabelText('Full name')).toHaveAttribute('aria-invalid', 'true');
  });
});
