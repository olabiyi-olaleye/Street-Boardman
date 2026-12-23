import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import Settings from './Settings';
import Security from './Security';
import { api } from '../../api/client';

vi.mock('../../api/client', () => ({ api: { get: vi.fn(), patch: vi.fn(), post: vi.fn() } }));
const auth = { logout: vi.fn(), refresh: vi.fn(), user: { mfaEnabled: false } };
vi.mock('../../context/AuthContext', () => ({ useAuth: () => auth }));

beforeEach(() => {
  vi.clearAllMocks();
  auth.user = { mfaEnabled: false };
});

describe('Admin settings and security (FEAT-072)', () => {
  it('shows each setting in its own tile, with its hint read out, and saves percentages as rates', async () => {
    api.get.mockResolvedValue({
      settings: {
        boardmanCommissionRate: 0.05, platformCommissionRate: 0.05, resultConfirmationWindowHours: 12, minimumBetters: 3,
        tier0DailyDepositNgn: 50000, tier0MaxStakeNgn: 20000, kycRequiredAboveNgn: 50000, tier1DailyDepositNgn: 500000, tier1DailyWithdrawalNgn: 200000,
        largeTransactionNgn: 100000, largeDailyTotalNgn: 250000,
      },
    });
    api.patch.mockResolvedValue({});
    render(<MemoryRouter><Settings /></MemoryRouter>);

    const window = await screen.findByLabelText('Result confirmation window (hours)');
    expect(window).toHaveValue(12);
    expect(window).toHaveAccessibleDescription('How long Betters have to report a problem before a result confirms itself.');
    expect(screen.getByLabelText('Minimum betters to run a competition')).toHaveAccessibleDescription(/refunded in full/);

    fireEvent.change(screen.getByLabelText('Default Boardman commission (%)'), { target: { value: '7.5' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save Settings' }));
    await waitFor(() => expect(api.patch).toHaveBeenCalledWith('/admin/settings', {
      boardmanCommissionRate: 0.075,
      platformCommissionRate: 0.05,
      resultConfirmationWindowHours: 12,
      minimumBetters: 3,
      tier0DailyDepositNgn: 50000,
      tier0MaxStakeNgn: 20000,
      kycRequiredAboveNgn: 50000,
      tier1DailyDepositNgn: 500000,
      tier1DailyWithdrawalNgn: 200000,
      largeTransactionNgn: 100000,
      largeDailyTotalNgn: 250000,
      business: {},
    }));
    expect(await screen.findByRole('status')).toHaveTextContent('Settings updated');
  });

  it('puts two-factor and password side by side, each with its own heading and state', () => {
    render(<MemoryRouter><Security /></MemoryRouter>);

    expect(screen.getByRole('heading', { level: 2, name: 'Two-factor authentication' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 2, name: 'Password' })).toBeInTheDocument();
    expect(screen.getByText('Off')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Set up two-factor authentication' })).toBeInTheDocument();
    expect(screen.getByText('Changing your password signs you out on every other device.')).toBeInTheDocument();
  });

  it('offers to turn two-factor off with a code when it is on', () => {
    auth.user = { mfaEnabled: true };
    render(<MemoryRouter><Security /></MemoryRouter>);

    expect(screen.getByText('On')).toBeInTheDocument();
    const turnOff = screen.getByRole('button', { name: 'Turn off' });
    expect(turnOff).toBeDisabled();
    fireEvent.change(screen.getByLabelText('Authentication code'), { target: { value: '12a3456' } });
    expect(screen.getByLabelText('Authentication code')).toHaveValue('123456');
    expect(turnOff).toBeEnabled();
  });
});

describe('Money limits on the Settings page (FEAT-096)', () => {
  it('shows the four tier limits and saves a changed one', async () => {
    api.get.mockResolvedValue({
      settings: {
        boardmanCommissionRate: 0.05, platformCommissionRate: 0.03, resultConfirmationWindowHours: 2, minimumBetters: 2,
        tier0DailyDepositNgn: 50000, tier0MaxStakeNgn: 20000, kycRequiredAboveNgn: 50000, tier1DailyDepositNgn: 500000, tier1DailyWithdrawalNgn: 200000,
        largeTransactionNgn: 100000, largeDailyTotalNgn: 250000,
      },
    });
    api.patch.mockResolvedValue({});
    render(<MemoryRouter><Settings /></MemoryRouter>);
    const stake = await screen.findByLabelText('Unverified: largest single stake');
    expect(stake).toHaveValue(20000);
    expect(screen.getByLabelText('Verified: withdrawals per 24 hours')).toHaveValue(200000);
    fireEvent.change(stake, { target: { value: '25000' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save Settings' }));
    await waitFor(() => expect(api.patch).toHaveBeenCalledWith('/admin/settings', expect.objectContaining({ tier0MaxStakeNgn: 25000 })));
  });
});

describe('Business details on the Settings page (FEAT-103)', () => {
  it('loads and saves the text fields', async () => {
    api.get.mockResolvedValue({
      settings: {
        boardmanCommissionRate: 0.05, platformCommissionRate: 0.03, resultConfirmationWindowHours: 2, minimumBetters: 2,
        tier0DailyDepositNgn: 50000, tier0MaxStakeNgn: 20000, kycRequiredAboveNgn: 50000, tier1DailyDepositNgn: 500000, tier1DailyWithdrawalNgn: 200000,
        largeTransactionNgn: 100000, largeDailyTotalNgn: 250000,
      },
      business: { businessName: 'Example Ventures Ltd', businessRcNumber: '', businessLicence: '', businessAddress: '', businessEmail: '', businessPhone: '' },
    });
    api.patch.mockResolvedValue({});
    render(<MemoryRouter><Settings /></MemoryRouter>);
    expect(await screen.findByLabelText('Registered company name')).toHaveValue('Example Ventures Ltd');
    const email = screen.getByLabelText('Support email');
    expect(email).toHaveAttribute('type', 'email');
    fireEvent.change(email, { target: { value: 'help@example.com' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save Settings' }));
    await waitFor(() => expect(api.patch).toHaveBeenCalledWith('/admin/settings', expect.objectContaining({
      business: expect.objectContaining({ businessName: 'Example Ventures Ltd', businessEmail: 'help@example.com' }),
    })));
  });
});
