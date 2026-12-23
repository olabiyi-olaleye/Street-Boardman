import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import PlaySafely from './PlaySafely';
import { api } from '../../api/client';

vi.mock('../../api/client', () => ({ api: { get: vi.fn(), put: vi.fn(), post: vi.fn() } }));
vi.mock('../../context/AuthContext', () => ({ useAuth: () => ({ user: { role: 'BETTER' }, logout: vi.fn() }) }));

const controls = (over = {}) => ({ limits: [], selfExclusion: null, coolingOffUntil: null, ...over });

beforeEach(() => {
  vi.clearAllMocks();
  api.get.mockImplementation((p) => Promise.resolve(p === '/users/me/gambling-controls' ? controls() : { notifications: [], unread: 0 }));
});

const renderPage = () => render(<MemoryRouter><PlaySafely /></MemoryRouter>);

describe('Play safely (FEAT-080)', () => {
  it('saves a limit and says when it applies', async () => {
    api.put.mockResolvedValue({ limit: { kind: 'STAKE', period: 'WEEK', amount: '5000', pending: null } });
    renderPage();
    fireEvent.change(await screen.findByLabelText('Per'), { target: { value: 'WEEK' } });
    fireEvent.change(screen.getByLabelText('Most I can spend (₦)'), { target: { value: '5000' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save limit' }));
    await waitFor(() => expect(api.put).toHaveBeenCalledWith('/users/me/limits', { kind: 'STAKE', period: 'WEEK', amount: 5000 }));
    expect(await screen.findByRole('status')).toHaveTextContent('applies now');
  });

  it('shows usage and queues removal of a limit', async () => {
    api.get.mockImplementation((p) => Promise.resolve(p === '/users/me/gambling-controls'
      ? controls({ limits: [{ kind: 'DEPOSIT', period: 'DAY', amount: '2000', used: '500', pending: null }] })
      : { notifications: [], unread: 0 }));
    api.put.mockResolvedValue({ limit: {} });
    renderPage();
    expect(await screen.findByText('₦500 of ₦2,000 used')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Remove' }));
    await waitFor(() => expect(api.put).toHaveBeenCalledWith('/users/me/limits', { kind: 'DEPOSIT', period: 'DAY', amount: null }));
  });

  it('asks twice before a 24-hour break', async () => {
    api.post.mockResolvedValue({ coolingOff: { until: new Date().toISOString() } });
    renderPage();
    fireEvent.click(await screen.findByRole('button', { name: 'Start a 24-hour break' }));
    expect(api.post).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Yes, start my break' }));
    await waitFor(() => expect(api.post).toHaveBeenCalledWith('/users/me/cooling-off'));
  });

  it('only self-excludes once a period is chosen and the warning is ticked', async () => {
    api.post.mockResolvedValue({ selfExclusion: { until: new Date().toISOString() } });
    renderPage();
    const stop = await screen.findByRole('button', { name: 'Stop betting' });
    fireEvent.click(screen.getByLabelText('30 days'));
    expect(stop).toBeDisabled();
    fireEvent.click(screen.getByLabelText('I understand this cannot be undone or shortened.'));
    fireEvent.click(stop);
    await waitFor(() => expect(api.post).toHaveBeenCalledWith('/users/me/self-exclusion', { period: '30d', confirm: true }));
  });

  it('tells an excluded Better so, and offers no break on top', async () => {
    api.get.mockImplementation((p) => Promise.resolve(p === '/users/me/gambling-controls' ? controls({ selfExclusion: { permanent: true } }) : { notifications: [], unread: 0 }));
    renderPage();
    expect(await screen.findByText('You have stopped betting permanently.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Start a 24-hour break' })).toBeDisabled();
  });
});
