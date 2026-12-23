import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import Landing from './Landing';

// Landing uses react-router-dom's <Link>, which throws without a Router
// context, so it's rendered inside a MemoryRouter here the same way App.jsx
// provides a real Router at runtime.
function renderLanding() {
  return render(
    <MemoryRouter>
      <Landing />
    </MemoryRouter>
  );
}

describe('Landing', () => {
  it('shows the two registration choices with the correct destinations', () => {
    renderLanding();

    expect(screen.getByRole('heading', { name: 'The street board, on your phone.' })).toBeInTheDocument();

    const betterLink = screen.getByRole('link', { name: /^I want to bet/ });
    expect(betterLink).toHaveAttribute('href', '/register/better');

    const boardmanLink = screen.getByRole('link', { name: /^Become a Boardman/ });
    expect(boardmanLink).toHaveAttribute('href', '/register/boardman');
  });

  it('says it is for adults and how payouts work, without custody claims (FEAT-088)', () => {
    renderLanding();
    expect(screen.getByText((text) => text.includes('payouts worked out by the app. 18+ only.'))).toBeInTheDocument();
  });

  it('offers a way to log in for people who already have an account', () => {
    renderLanding();

    const loginLink = screen.getByRole('link', { name: 'Log in' });
    expect(loginLink).toHaveAttribute('href', '/login');
  });
});
