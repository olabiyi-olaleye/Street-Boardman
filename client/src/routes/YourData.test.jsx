import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import YourData from './YourData';
import { api } from '../api/client';

vi.mock('../api/client', () => ({ api: { get: vi.fn(), post: vi.fn() } }));
const auth = { user: { role: 'BOARDMAN' }, logout: vi.fn(), refresh: vi.fn() };
vi.mock('../context/AuthContext', () => ({ useAuth: () => auth }));

beforeEach(() => {
  vi.clearAllMocks();
  api.get.mockImplementation((p) => Promise.resolve(p === '/users/me/export' ? { user: { fullName: 'Ada' } } : { notifications: [], unread: 0 }));
  URL.createObjectURL = vi.fn(() => 'blob:x');
  URL.revokeObjectURL = vi.fn();
});

const renderPage = () =>
  render(
    <MemoryRouter initialEntries={['/account/data']}>
      <Routes>
        <Route path="/account/data" element={<YourData />} />
        <Route path="/" element={<p>Landing</p>} />
      </Routes>
    </MemoryRouter>
  );

describe('Your data (FEAT-081)', () => {
  it('downloads the export as a file through the API client', async () => {
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
    renderPage();
    fireEvent.click(screen.getByRole('button', { name: 'Download my data' }));
    await waitFor(() => expect(click).toHaveBeenCalled());
    expect(api.get).toHaveBeenCalledWith('/users/me/export');
    expect(URL.createObjectURL).toHaveBeenCalled();
    click.mockRestore();
  });

  it('deletes only with the PIN and the word DELETE, then leaves the app', async () => {
    api.post.mockResolvedValue({ deleted: true });
    renderPage();
    fireEvent.click(screen.getByRole('button', { name: 'Delete my account' }));
    const go = screen.getByRole('button', { name: 'Delete for good' });
    fireEvent.change(screen.getByLabelText('Your PIN'), { target: { value: '1234' } });
    fireEvent.change(screen.getByLabelText('Type DELETE to confirm'), { target: { value: 'delete' } });
    expect(go).toBeDisabled();
    fireEvent.change(screen.getByLabelText('Type DELETE to confirm'), { target: { value: 'DELETE' } });
    fireEvent.click(go);
    await waitFor(() => expect(api.post).toHaveBeenCalledWith('/users/me/delete', { pin: '1234', confirm: 'DELETE' }));
    expect(await screen.findByText('Landing')).toBeInTheDocument();
    expect(auth.refresh).toHaveBeenCalled();
  });

  it("shows the server's reason when deletion is refused", async () => {
    api.post.mockRejectedValue(new Error('Withdraw your remaining balance before deleting your account'));
    renderPage();
    fireEvent.click(screen.getByRole('button', { name: 'Delete my account' }));
    fireEvent.change(screen.getByLabelText('Your PIN'), { target: { value: '1234' } });
    fireEvent.change(screen.getByLabelText('Type DELETE to confirm'), { target: { value: 'DELETE' } });
    fireEvent.click(screen.getByRole('button', { name: 'Delete for good' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Withdraw your remaining balance');
    expect(screen.getByLabelText('Your PIN')).toHaveValue('');
  });
});
