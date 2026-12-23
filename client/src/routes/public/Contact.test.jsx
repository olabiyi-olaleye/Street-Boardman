import { describe, it, expect, vi } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import Contact from './Contact';
import SiteFooter from '../../components/SiteFooter';
import { usePublicInfo } from '../../lib/usePublicInfo';

vi.mock('../../lib/usePublicInfo', () => ({ usePublicInfo: vi.fn() }));

const renderIt = (ui) => render(<MemoryRouter>{ui}</MemoryRouter>);

describe('Footer and Contact (FEAT-103)', () => {
  it('the footer links every legal page and Contact, and shows no business details when none are set', () => {
    usePublicInfo.mockReturnValue({ business: {} });
    renderIt(<SiteFooter />);
    const nav = screen.getByRole('navigation', { name: 'About StreetBoardman' });
    expect(within(nav).getAllByRole('link').map((a) => a.getAttribute('href'))).toEqual([
      '/legal/terms', '/legal/privacy', '/legal/responsible-gambling', '/legal/cookies', '/legal/boardman-agreement', '/contact',
    ]);
    expect(screen.queryByText(/RC /)).toBeNull();
    expect(screen.queryByText(/Licence/)).toBeNull();
  });

  it('the footer shows the details that are set', () => {
    usePublicInfo.mockReturnValue({ business: { businessName: 'Example Ventures Ltd', businessRcNumber: '1234567', businessLicence: 'LSLGA 00/00' } });
    renderIt(<SiteFooter />);
    expect(screen.getByText('Example Ventures Ltd · RC 1234567')).toBeInTheDocument();
    expect(screen.getByText('Licence: LSLGA 00/00')).toBeInTheDocument();
  });

  it('Contact lists only filled fields, with email and phone links', () => {
    usePublicInfo.mockReturnValue({ business: { businessEmail: 'help@example.com', businessPhone: '0803 123 4567' } });
    renderIt(<Contact />);
    expect(screen.getByRole('heading', { level: 1, name: 'Contact us' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'help@example.com' })).toHaveAttribute('href', 'mailto:help@example.com');
    expect(screen.getByRole('link', { name: '0803 123 4567' })).toHaveAttribute('href', 'tel:08031234567');
    expect(screen.queryByText('Company')).toBeNull();
    expect(screen.queryByText('Address')).toBeNull();
  });

  it('Contact with nothing set offers Feedback and says the rest is being prepared', () => {
    usePublicInfo.mockReturnValue({ business: {} });
    renderIt(<Contact />);
    expect(screen.getByRole('link', { name: 'Open Feedback' })).toHaveAttribute('href', '/feedback');
    expect(screen.getByText('Other contact details are being prepared.')).toBeInTheDocument();
  });
});
