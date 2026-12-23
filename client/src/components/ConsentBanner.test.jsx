import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import ConsentBanner from './ConsentBanner';
import RegisterBetter from '../routes/auth/RegisterBetter';
import RegisterBoardman from '../routes/auth/RegisterBoardman';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { usePublicInfo } from '../lib/usePublicInfo';

vi.mock('../api/client', () => ({ api: { post: vi.fn(), get: vi.fn() } }));
vi.mock('../context/AuthContext', () => ({ useAuth: vi.fn() }));
vi.mock('../lib/usePublicInfo', () => ({ usePublicInfo: vi.fn() }));

const versions = { TERMS: '2026-10-27', PRIVACY: '2026-10-27' };
const on = { requireConsent: true, policyVersions: versions };
const off = { requireConsent: false, policyVersions: versions };
const policyBox = { name: 'I accept the terms of use and the privacy notice.' };

describe('Policy consent (FEAT-102)', () => {
  beforeEach(() => {
    api.post.mockReset();
    useAuth.mockReturnValue({ user: { role: 'BETTER' }, consentRequired: true, refresh: vi.fn() });
  });

  it('sign-up has no policy box while consent is off', () => {
    usePublicInfo.mockReturnValue(off);
    render(<MemoryRouter><RegisterBetter /></MemoryRouter>);
    expect(screen.queryByRole('checkbox', policyBox)).toBeNull();
  });

  it('sign-up requires the box and sends acceptPolicies while consent is on', async () => {
    usePublicInfo.mockReturnValue(on);
    api.post.mockResolvedValue({});
    render(<MemoryRouter><RegisterBetter /></MemoryRouter>);
    const box = screen.getByRole('checkbox', policyBox);
    expect(box).toBeRequired();
    expect(screen.getByRole('link', { name: 'terms of use' })).toHaveAttribute('href', '/legal/terms');
    fireEvent.change(screen.getByLabelText('Full name'), { target: { value: 'Ngozi Better' } });
    fireEvent.change(screen.getByLabelText('Phone number'), { target: { value: '08031234567' } });
    fireEvent.change(screen.getByLabelText('Choose a 6-digit PIN'), { target: { value: '123456' } });
    fireEvent.click(screen.getByRole('checkbox', { name: /18 or older/ }));
    fireEvent.click(box);
    fireEvent.submit(box.closest('form'));
    await waitFor(() => expect(api.post).toHaveBeenCalledWith('/auth/register/better', expect.objectContaining({ acceptPolicies: true })));
  });

  it('Boardman sign-up also links the Boardman agreement (FEAT-105)', () => {
    usePublicInfo.mockReturnValue(on);
    render(<MemoryRouter><RegisterBoardman /></MemoryRouter>);
    expect(screen.getByRole('checkbox', { name: 'I accept the terms of use, the Boardman agreement and the privacy notice.' })).toBeRequired();
    expect(screen.getByRole('link', { name: 'Boardman agreement' })).toHaveAttribute('href', '/legal/boardman-agreement');
  });

  it('the banner names the Boardman agreement for Boardmen only (FEAT-105)', () => {
    usePublicInfo.mockReturnValue(on);
    useAuth.mockReturnValue({ user: { role: 'BOARDMAN' }, consentRequired: true, refresh: vi.fn() });
    const { unmount } = render(<MemoryRouter><ConsentBanner /></MemoryRouter>);
    expect(screen.getByRole('link', { name: 'Boardman agreement' })).toHaveAttribute('href', '/legal/boardman-agreement');
    unmount();
    useAuth.mockReturnValue({ user: { role: 'BETTER' }, consentRequired: true, refresh: vi.fn() });
    render(<MemoryRouter><ConsentBanner /></MemoryRouter>);
    expect(screen.queryByRole('link', { name: 'Boardman agreement' })).toBeNull();
  });

  it('the banner records acceptance of the current versions', async () => {
    const refresh = vi.fn();
    useAuth.mockReturnValue({ user: { role: 'BETTER' }, consentRequired: true, refresh });
    usePublicInfo.mockReturnValue(on);
    api.post.mockResolvedValue({ required: false });
    render(<MemoryRouter><ConsentBanner /></MemoryRouter>);
    expect(screen.getByRole('region', { name: 'Please accept our terms to keep playing' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'I accept' }));
    await waitFor(() => expect(refresh).toHaveBeenCalled());
    expect(api.post).toHaveBeenCalledWith('/users/me/consent', versions);
  });

  it.each([
    ['consent is off', off, { user: { role: 'BETTER' }, consentRequired: true }],
    ['already accepted', on, { user: { role: 'BETTER' }, consentRequired: false }],
    ['staff', on, { user: { role: 'ADMIN' }, consentRequired: true }],
    ['signed out', on, { user: null, consentRequired: false }],
  ])('the banner stays hidden when %s', (_, info, auth) => {
    usePublicInfo.mockReturnValue(info);
    useAuth.mockReturnValue({ ...auth, refresh: vi.fn() });
    const { container } = render(<MemoryRouter><ConsentBanner /></MemoryRouter>);
    expect(container).toBeEmptyDOMElement();
  });
});
