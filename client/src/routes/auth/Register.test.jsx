import { describe, it, expect, vi } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import RegisterBetter from './RegisterBetter';
import RegisterBoardman from './RegisterBoardman';

vi.mock('../../api/client', () => ({ api: { post: vi.fn() } }));
vi.mock('../../context/AuthContext', () => ({ useAuth: () => ({ refresh: vi.fn() }) }));

describe('Register screens (FEAT-068)', () => {
  it('tells a new Better what the PIN is for and that the platform holds the stake', () => {
    render(<MemoryRouter><RegisterBetter /></MemoryRouter>);
    expect(screen.getByLabelText('Choose a PIN (4+ digits)')).toHaveAccessibleDescription(
      'You will use it to log in and to confirm withdrawals.'
    );
    expect(screen.getByText('Your stake is held by the platform, not the Boardman.')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Back' })).toHaveAttribute('href', '/');
  });

  it('shows a would-be Boardman the approval steps before the form, without raw enums', () => {
    render(<MemoryRouter><RegisterBoardman /></MemoryRouter>);
    const steps = screen.getByRole('list', { name: 'How approval works' });
    expect(within(steps).getAllByRole('listitem').map((li) => li.textContent)).toEqual([
      '1Apply here', '2An Admin reviews you', '3Run real competitions',
    ]);
    expect(screen.queryByText(/PENDING_APPROVAL/)).not.toBeInTheDocument();
  });
});
