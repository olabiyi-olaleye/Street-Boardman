import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import ForgotPin from './ForgotPin';
import { api } from '../../api/client';

vi.mock('../../api/client', () => ({ api: { post: vi.fn() } }));

const renderPage = () => render(<MemoryRouter><ForgotPin /></MemoryRouter>);

describe('ForgotPin (FEAT-100)', () => {
  beforeEach(() => api.post.mockReset());

  it('texts a code, then sets a new PIN', async () => {
    api.post.mockResolvedValueOnce({ sent: true, demoMode: true }).mockResolvedValueOnce({ reset: true });
    renderPage();
    fireEvent.change(screen.getByLabelText('Phone number'), { target: { value: '08031234567' } });
    fireEvent.click(screen.getByRole('button', { name: 'Text me a code' }));
    await screen.findByLabelText('Code from the text');
    expect(api.post).toHaveBeenCalledWith('/auth/pin-reset/request', { phone: '08031234567' });
    expect(screen.getByText(/texts are not sent yet/)).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText('Code from the text'), { target: { value: '123456' } });
    fireEvent.change(screen.getByLabelText('New 6-digit PIN'), { target: { value: '654321' } });
    fireEvent.click(screen.getByRole('button', { name: 'Set new PIN' }));
    await screen.findByText(/Your PIN is changed/);
    expect(api.post).toHaveBeenLastCalledWith('/auth/pin-reset/confirm', { phone: '08031234567', code: '123456', newPin: '654321' });
    expect(screen.getByRole('link', { name: 'Log in' })).toHaveAttribute('href', '/login');
  });

  it('hides the pilot note outside demo mode and marks a bad code field', async () => {
    const err = Object.assign(new Error('That code is wrong or has expired. Request a new one.'), { fields: ['code'] });
    api.post.mockResolvedValueOnce({ sent: true, demoMode: false }).mockRejectedValueOnce(err);
    renderPage();
    fireEvent.change(screen.getByLabelText('Phone number'), { target: { value: '08031234567' } });
    fireEvent.click(screen.getByRole('button', { name: 'Text me a code' }));
    await screen.findByLabelText('Code from the text');
    expect(screen.queryByText(/texts are not sent yet/)).toBeNull();

    fireEvent.change(screen.getByLabelText('Code from the text'), { target: { value: '000000' } });
    fireEvent.change(screen.getByLabelText('New 6-digit PIN'), { target: { value: '654321' } });
    fireEvent.click(screen.getByRole('button', { name: 'Set new PIN' }));
    await screen.findByRole('alert');
    await waitFor(() => expect(screen.getByLabelText('Code from the text')).toHaveAttribute('aria-invalid', 'true'));
  });
});
