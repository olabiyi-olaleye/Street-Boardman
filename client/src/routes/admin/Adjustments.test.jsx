import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor, within } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import Adjustments from './Adjustments';
import Users from './Users';
import { api } from '../../api/client';

vi.mock('../../api/client', () => ({ api: { get: vi.fn(), post: vi.fn(), patch: vi.fn() } }));
vi.mock('../../context/AuthContext', () => ({ useAuth: () => ({ user: { id: 'me' }, logout: vi.fn() }) }));

const adj = (id, requestedById, amount = '1500') => ({
  id, amount, reason: 'Refund for a stake lost to an app error', status: 'PENDING', createdAt: '2026-12-20T10:00:00Z',
  wallet: { user: { fullName: 'Ada Obi', phone: '08022222222' } },
  requestedBy: { id: requestedById, fullName: requestedById === 'me' ? 'Me' : 'Other Admin' },
});

beforeEach(() => {
  vi.clearAllMocks();
  api.post.mockResolvedValue({});
  api.patch.mockResolvedValue({});
});

const at = (url, el) => render(<MemoryRouter initialEntries={[url]}><Routes><Route path="/admin/:page" element={el} /></Routes></MemoryRouter>);

describe('Balance adjustments (FEAT-083)', () => {
  it('proposes a signed amount for the user picked on the Users page', async () => {
    api.get.mockResolvedValue({ adjustments: [], page: { total: 0 } });
    at('/admin/adjustments?user=u1&name=Ada%20Obi', <Adjustments />);

    expect(await screen.findByRole('heading', { name: "Adjust Ada Obi's balance" })).toBeInTheDocument();
    fireEvent.click(screen.getByLabelText('Take money'));
    fireEvent.change(screen.getByLabelText('Amount (₦)'), { target: { value: '250' } });
    fireEvent.change(screen.getByLabelText('Reason'), { target: { value: 'Duplicate demo deposit' } });
    fireEvent.click(screen.getByRole('button', { name: 'Send for approval' }));

    await waitFor(() => expect(api.post).toHaveBeenCalledWith('/admin/adjustments', { userId: 'u1', amount: -250, reason: 'Duplicate demo deposit' }));
    expect(await screen.findByRole('status')).toHaveTextContent('Another admin must approve');
  });

  it("lets another admin approve or reject, but never one's own proposal", async () => {
    api.get.mockResolvedValue({ adjustments: [adj('a1', 'other'), adj('a2', 'me', '-300')], page: { total: 2 } });
    at('/admin/adjustments', <Adjustments />);

    const [theirs, mine] = await screen.findAllByTestId('adjustment-card');
    expect(within(mine).queryByRole('button', { name: 'Approve' })).not.toBeInTheDocument();
    expect(within(mine).getByText(/different admin must review/)).toBeInTheDocument();
    expect(within(mine).getByText('−₦300')).toBeInTheDocument();

    expect(within(theirs).getByRole('button', { name: 'Reject' })).toBeDisabled();
    fireEvent.click(within(theirs).getByRole('button', { name: 'Approve' }));
    await waitFor(() => expect(api.patch).toHaveBeenCalledWith('/admin/adjustments/a1/approve', {}));
  });

  it('starts from a row on the Users page, which can also search', async () => {
    api.get.mockResolvedValue({ users: [{ id: 'u1', fullName: 'Ada Obi', phone: '08022222222', role: 'BETTER', status: 'ACTIVE' }] });
    at('/admin/users', <Users />);

    expect(await screen.findByRole('link', { name: 'Adjust balance' })).toHaveAttribute('href', '/admin/adjustments?user=u1&name=Ada+Obi');
    fireEvent.change(screen.getByLabelText('Search users'), { target: { value: '0802' } });
    fireEvent.click(screen.getByRole('button', { name: 'Search' }));
    await waitFor(() => expect(api.get).toHaveBeenLastCalledWith('/admin/users?q=0802'));
  });
});

describe('Staff roles on the Users page (FEAT-084)', () => {
  it("changes another admin's role, and locks your own", async () => {
    api.get.mockResolvedValue({ users: [
      { id: 'me', fullName: 'Me', phone: '08000000000', role: 'ADMIN', staffRole: 'SUPER_ADMIN', status: 'ACTIVE' },
      { id: 'a2', fullName: 'Second Admin', phone: '08000000009', role: 'ADMIN', staffRole: 'SUPER_ADMIN', status: 'ACTIVE' },
    ] });
    at('/admin/users', <Users />);

    expect(await screen.findByLabelText('Staff role for Me')).toBeDisabled();
    const theirs = screen.getByLabelText('Staff role for Second Admin');
    expect(theirs).toHaveValue('SUPER_ADMIN');
    fireEvent.change(theirs, { target: { value: 'FINANCE' } });
    await waitFor(() => expect(api.patch).toHaveBeenCalledWith('/admin/staff/a2/role', { staffRole: 'FINANCE' }));
    fireEvent.change(theirs, { target: { value: '' } });
    await waitFor(() => expect(api.patch).toHaveBeenLastCalledWith('/admin/staff/a2/role', { staffRole: null }));
  });
});

describe('Under-18 users on the Users page (FEAT-086)', () => {
  it('marks a user whose ID showed them under 18', async () => {
    api.get.mockResolvedValue({ users: [
      { id: 'u1', fullName: 'Young One', phone: '08022222221', role: 'BETTER', status: 'ACTIVE', ageRestrictedAt: '2026-12-23T10:00:00Z' },
      { id: 'u2', fullName: 'Adult One', phone: '08022222222', role: 'BETTER', status: 'ACTIVE', ageRestrictedAt: null },
    ] });
    at('/admin/users', <Users />);
    expect(await screen.findAllByText('Under 18: play blocked')).toHaveLength(1);
  });
});
