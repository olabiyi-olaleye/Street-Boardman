import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import LegalPage from './LegalPage';
import { LEGAL_DOCS, LEGAL_SLUGS, isApproved } from '../../legal';

const renderAt = (path) => render(
  <MemoryRouter initialEntries={[path]}>
    <Routes><Route path="/legal/:doc" element={<LegalPage />} /></Routes>
  </MemoryRouter>
);

describe('Legal pages (FEAT-101)', () => {
  it('has the four documents, each with a valid status', () => {
    expect(LEGAL_SLUGS).toEqual(['terms', 'privacy', 'responsible-gambling', 'cookies', 'boardman-agreement']);
    for (const slug of LEGAL_SLUGS) {
      expect(['pending', 'draft', 'approved']).toContain(LEGAL_DOCS[slug].status);
      if (LEGAL_DOCS[slug].status !== 'pending') expect(LEGAL_DOCS[slug].sections.length).toBeGreaterThan(0);
    }
  });

  it('says a document without approved text is being prepared', () => {
    renderAt('/legal/terms');
    expect(screen.getByRole('heading', { level: 1, name: 'Terms of use' })).toBeInTheDocument();
    expect(screen.getByText(/Being prepared — contact us via Feedback/)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Open Feedback' })).toHaveAttribute('href', '/feedback');
    expect(isApproved('terms')).toBe(false);
  });

  it('has a Boardman agreement page, not yet approved (FEAT-105)', () => {
    renderAt('/legal/boardman-agreement');
    expect(screen.getByRole('heading', { level: 1, name: 'Boardman agreement' })).toBeInTheDocument();
    expect(screen.getByText(/Being prepared/)).toBeInTheDocument();
    expect(isApproved('boardman-agreement')).toBe(false);
  });

  it('shows an unknown document as not found', () => {
    renderAt('/legal/nope');
    expect(screen.getByRole('heading', { level: 1, name: 'We could not find that page' })).toBeInTheDocument();
  });

  it('labels a draft and shows its sections', () => {
    const saved = LEGAL_DOCS.cookies;
    LEGAL_DOCS.cookies = { title: 'Cookies', status: 'draft', updated: '2026-12-23', sections: [{ heading: 'What we store', paragraphs: ['Two login cookies.'] }] };
    try {
      renderAt('/legal/cookies');
      expect(screen.getByRole('note')).toHaveTextContent('draft pending legal review');
      expect(screen.getByRole('heading', { level: 2, name: 'What we store' })).toBeInTheDocument();
      expect(screen.getByText('Last updated 2026-12-23')).toBeInTheDocument();
    } finally {
      LEGAL_DOCS.cookies = saved;
    }
  });
});
