import { describe, it, expect, vi } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { StatusBadge } from './ui/status-badge';
import AdminLayout from './AdminLayout';
import TopBar from './TopBar';
import BottomNav from './BottomNav';

vi.mock('../context/AuthContext', () => ({
  useAuth: () => ({ logout: vi.fn() }),
}));

describe('StatusBadge (FEAT-067)', () => {
  it('shows a human label instead of the raw enum', () => {
    render(<StatusBadge kind="competition" status="PENDING_CONFIRMATION" />);
    expect(screen.getByText('Result pending')).toBeInTheDocument();
    expect(screen.queryByText(/PENDING_CONFIRMATION/)).not.toBeInTheDocument();
  });

  it('gives waiting, attention and win states different chips', () => {
    render(
      <>
        <StatusBadge kind="competition" status="PENDING_CONFIRMATION" />
        <StatusBadge kind="competition" status="DISPUTED" />
        <StatusBadge kind="bet" status="WON" />
      </>
    );
    const classes = ['Result pending', 'Disputed', 'Won'].map((l) => screen.getByText(l).className);
    expect(new Set(classes).size).toBe(3);
  });

  it('falls back to a readable label for a status it does not know', () => {
    render(<StatusBadge kind="competition" status="SOMETHING_NEW" />);
    expect(screen.getByText('something new')).toBeInTheDocument();
  });
});

describe('AdminLayout (FEAT-067)', () => {
  it('reaches every admin screen from one menu and marks the current one', () => {
    render(
      <MemoryRouter initialEntries={['/admin/disputes']}>
        <AdminLayout title="Disputes"><p>body</p></AdminLayout>
      </MemoryRouter>
    );
    const nav = screen.getByRole('navigation', { name: 'Admin' });
    const hrefs = within(nav).getAllByRole('link').map((a) => a.getAttribute('href'));
    expect(hrefs).toEqual(expect.arrayContaining([
      '/admin', '/admin/boardmen', '/admin/disputes', '/admin/competitions', '/admin/users', '/admin/ledger',
      '/admin/settings', '/admin/pilot', '/admin/feedback', '/admin/audit-logs', '/admin/security',
    ]));
    expect(within(nav).getByRole('link', { name: 'Disputes' })).toHaveAttribute('aria-current', 'page');
    expect(screen.getByRole('heading', { level: 1, name: 'Disputes' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Log out' })).toBeInTheDocument();
  });
});

describe('TopBar and BottomNav (FEAT-067)', () => {
  it('keeps named feedback and log-out controls even though they are icons', () => {
    render(<MemoryRouter initialEntries={['/better/wallet']}><TopBar title="Wallet" back="/better" /></MemoryRouter>);
    expect(screen.getByRole('link', { name: 'Feedback' })).toHaveAttribute('href', '/feedback');
    expect(screen.getByRole('button', { name: 'Log out' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Back' })).toHaveAttribute('href', '/better');
  });

  it('labels every tab and marks the active one', () => {
    render(<MemoryRouter initialEntries={['/better/my-bets']}><BottomNav role="BETTER" /></MemoryRouter>);
    const nav = screen.getByRole('navigation', { name: 'Main' });
    expect(within(nav).getAllByRole('link')).toHaveLength(5);
    expect(within(nav).getByRole('link', { name: 'My Bets' })).toHaveAttribute('aria-current', 'page');
  });
});
