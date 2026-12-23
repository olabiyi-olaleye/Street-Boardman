import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import Feedback from './Feedback';
import TopBar from '../components/TopBar';
import { api } from '../api/client';

vi.mock('../api/client', () => ({
  // get: TopBar reads the unread notification count (FEAT-078).
  api: { post: vi.fn(), get: vi.fn(() => Promise.resolve({ notifications: [], unread: 0 })) },
}));

vi.mock('../context/AuthContext', () => ({
  useAuth: () => ({ user: { role: 'BETTER' }, logout: vi.fn() }),
}));

beforeEach(() => {
  vi.clearAllMocks();
});

function renderFeedback(state) {
  render(
    <MemoryRouter initialEntries={[{ pathname: '/feedback', state }]}>
      <Routes>
        <Route path="/feedback" element={<Feedback />} />
        <Route path="*" element={<p>Came back</p>} />
      </Routes>
    </MemoryRouter>
  );
}

describe('Feedback (FEAT-066)', () => {
  it('sends the message with the screen the tester came from, then offers the way back', async () => {
    api.post.mockResolvedValueOnce({ feedback: { id: 'f1' } });
    renderFeedback({ from: '/better/my-bets' });

    const send = screen.getByRole('button', { name: 'Send' });
    expect(send).toBeDisabled();
    fireEvent.change(screen.getByLabelText('Your feedback'), { target: { value: 'Where are my winnings?' } });
    fireEvent.click(send);

    expect(await screen.findByText('Thank you! Your feedback was sent.')).toBeInTheDocument();
    expect(api.post).toHaveBeenCalledWith('/feedback', { message: 'Where are my winnings?', page: '/better/my-bets' });
    fireEvent.click(screen.getByRole('button', { name: 'Back to where I was' }));
    expect(await screen.findByText('Came back')).toBeInTheDocument();
  });

  it("falls back to the role's home when 'from' is missing or not a plain app path", async () => {
    for (const state of [undefined, { from: 'javascript:alert(1)' }, { from: '/better?x=1' }]) {
      api.post.mockResolvedValueOnce({});
      const { unmount } = render(
        <MemoryRouter initialEntries={[{ pathname: '/feedback', state }]}>
          <Feedback />
        </MemoryRouter>
      );
      fireEvent.change(screen.getByLabelText('Your feedback'), { target: { value: 'Something broke' } });
      fireEvent.click(screen.getByRole('button', { name: 'Send' }));
      // eslint-disable-next-line no-await-in-loop
      await screen.findByText('Thank you! Your feedback was sent.');
      expect(api.post).toHaveBeenLastCalledWith('/feedback', { message: 'Something broke', page: '/better' });
      unmount();
    }
  });

  it('shows the server error and keeps the message', async () => {
    api.post.mockRejectedValueOnce(new Error('Thanks! You have sent a lot of feedback this hour. Try again later.'));
    renderFeedback({ from: '/better' });
    fireEvent.change(screen.getByLabelText('Your feedback'), { target: { value: 'Another note' } });
    fireEvent.click(screen.getByRole('button', { name: 'Send' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('a lot of feedback');
    expect(screen.getByLabelText('Your feedback')).toHaveValue('Another note');
  });
});

describe('TopBar feedback link (FEAT-066)', () => {
  it('links to the form from every screen, carrying the current screen, except on the form itself', () => {
    const { unmount } = render(
      <MemoryRouter initialEntries={['/better/wallet']}>
        <TopBar title="Wallet" />
      </MemoryRouter>
    );
    expect(screen.getByRole('link', { name: 'Feedback' })).toHaveAttribute('href', '/feedback');
    unmount();

    render(
      <MemoryRouter initialEntries={['/feedback']}>
        <TopBar title="Send Feedback" />
      </MemoryRouter>
    );
    expect(screen.queryByRole('link', { name: 'Feedback' })).not.toBeInTheDocument();
  });
});

describe('Feedback retention notice (FEAT-093)', () => {
  it('tells the writer how long feedback is kept, tied to the message box', () => {
    renderFeedback({ from: '/better' });
    expect(screen.getByLabelText('Your feedback')).toHaveAccessibleDescription(
      expect.stringContaining('We keep feedback for 12 months, then delete it automatically.')
    );
  });
});
