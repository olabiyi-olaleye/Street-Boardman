import { describe, it, expect, vi } from 'vitest';
import { render, screen, within, fireEvent, waitFor } from '@testing-library/react';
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
    expect(screen.getByText('Your stake goes into the competition pool, not to the Boardman.')).toBeInTheDocument();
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

describe('18+ declaration (FEAT-085)', () => {
  const label = 'I am 18 or older. Betting on StreetBoardman is for adults only.';

  it.each([
    ['Better', RegisterBetter],
    ['Boardman', RegisterBoardman],
  ])('the %s form requires it, unticked by default', (_, Form) => {
    render(<MemoryRouter><Form /></MemoryRouter>);
    const box = screen.getByRole('checkbox', { name: label });
    expect(box).not.toBeChecked();
    expect(box).toBeRequired();
  });

  it('sends confirmAdult with the sign-up', async () => {
    const { api } = await import('../../api/client');
    api.post.mockResolvedValue({});
    render(<MemoryRouter><RegisterBetter /></MemoryRouter>);
    fireEvent.change(screen.getByLabelText('Full name'), { target: { value: 'Ada Better' } });
    fireEvent.change(screen.getByLabelText('Phone number'), { target: { value: '08030000000' } });
    fireEvent.change(screen.getByLabelText('Choose a PIN (4+ digits)'), { target: { value: '1234' } });
    fireEvent.click(screen.getByRole('checkbox', { name: label }));
    fireEvent.click(screen.getByRole('button', { name: 'Register' }));
    await waitFor(() => expect(api.post).toHaveBeenCalledWith('/auth/register/better', expect.objectContaining({ confirmAdult: true })));
  });
});

describe('fields the server rejected are marked invalid (FEAT-091)', () => {
  it('sets aria-invalid on the named field and links it to the error', async () => {
    const { api } = await import('../../api/client');
    api.post.mockRejectedValue(Object.assign(new Error('PIN/password must be at least 4 characters'), { fields: ['pin'] }));
    render(<MemoryRouter><RegisterBetter /></MemoryRouter>);
    const pin = screen.getByLabelText('Choose a PIN (4+ digits)');
    expect(pin).not.toHaveAttribute('aria-invalid');

    fireEvent.change(screen.getByLabelText('Full name'), { target: { value: 'Ada Better' } });
    fireEvent.change(screen.getByLabelText('Phone number'), { target: { value: '08030000000' } });
    fireEvent.change(pin, { target: { value: '12' } });
    fireEvent.click(screen.getByRole('checkbox', { name: /18 or older/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Register' }));

    const alert = await screen.findByRole('alert');
    expect(pin).toHaveAttribute('aria-invalid', 'true');
    expect(pin.getAttribute('aria-describedby').split(' ')).toEqual(['reg-better-pin-hint', alert.id]);
    expect(pin).toHaveAccessibleDescription('You will use it to log in and to confirm withdrawals. PIN/password must be at least 4 characters');
    expect(screen.getByLabelText('Full name')).not.toHaveAttribute('aria-invalid');
  });
});
