import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import Notifications from './Notifications';
import TopBar from '../components/TopBar';
import { api } from '../api/client';

vi.mock('../api/client', () => ({ api: { get: vi.fn(), patch: vi.fn() } }));
vi.mock('../context/AuthContext', () => ({ useAuth: () => ({ user: { role: 'BETTER' }, logout: vi.fn() }) }));

const won = { id: 'n1', type: 'BET_WON', message: 'You won ₦4,000 on Tunde vs Seyi.', createdAt: '2026-12-20T10:00:00Z', readAt: null };
const paid = { id: 'n2', type: 'WITHDRAWAL_PAID', message: '₦1,000 sent to your bank.', createdAt: '2026-12-19T10:00:00Z', readAt: '2026-12-19T11:00:00Z' };

beforeEach(() => {
  vi.clearAllMocks();
  api.patch.mockResolvedValue({ marked: 1 });
});

describe('Notifications inbox (FEAT-078)', () => {
  it('lists messages with a title per type, flags new ones, and marks them read', async () => {
    api.get.mockResolvedValue({ notifications: [won, paid], unread: 1 });
    render(<MemoryRouter initialEntries={['/notifications']}><Notifications /></MemoryRouter>);

    expect(await screen.findByRole('heading', { name: 'You won' })).toBeInTheDocument();
    expect(screen.getByText('You won ₦4,000 on Tunde vs Seyi.')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Withdrawal paid' })).toBeInTheDocument();
    expect(screen.getAllByText('New')).toHaveLength(1);
    await waitFor(() => expect(api.patch).toHaveBeenCalledWith('/notifications/me/read-all'));
  });

  it('does not mark anything when all are already read, and explains an empty inbox', async () => {
    api.get.mockResolvedValue({ notifications: [], unread: 0 });
    render(<MemoryRouter initialEntries={['/notifications']}><Notifications /></MemoryRouter>);
    expect(await screen.findByText('Nothing yet')).toBeInTheDocument();
    expect(api.patch).not.toHaveBeenCalled();
  });

  it('shows the unread count on the header bell', async () => {
    api.get.mockResolvedValue({ notifications: [won], unread: 3 });
    render(<MemoryRouter initialEntries={['/better']}><TopBar title="Home" /></MemoryRouter>);
    expect(await screen.findByRole('link', { name: 'Notifications, 3 new' })).toHaveAttribute('href', '/notifications');
  });
});
