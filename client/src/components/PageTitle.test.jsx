import { describe, it, expect } from 'vitest';
import { render } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import PageTitle, { titleKeyFor } from './PageTitle';
import appSource from '../App.jsx?raw';
import common from '../locales/en/common.json';

// FEAT-090: one title per screen (WCAG 2.4.2).
describe('page titles', () => {
  const paths = [...appSource.matchAll(/path="([^"]+)"/g)].map((m) => m[1]).filter((p) => p !== '*' && p !== '/');

  it('gives every route in App.jsx its own, translated title', () => {
    expect(paths.length).toBeGreaterThan(30);
    for (const path of paths) {
      const key = titleKeyFor(path.replace(/:[^/]+/g, 'x1'));
      expect([path, key]).not.toEqual([path, 'home']);
      expect(common.titles[key]).toEqual(expect.any(String));
    }
  });

  it('tells a list from a single item', () => {
    expect(titleKeyFor('/better/my-bets')).toBe('myBets');
    expect(titleKeyFor('/better/my-bets/SB-000123')).toBe('ticket');
    expect(titleKeyFor('/better/competitions/abc')).toBe('competition');
  });

  it('sets document.title for the current page', () => {
    render(<MemoryRouter initialEntries={['/better/wallet']}><PageTitle /></MemoryRouter>);
    expect(document.title).toBe('Wallet · StreetBoardman');
    render(<MemoryRouter initialEntries={['/']}><PageTitle /></MemoryRouter>);
    expect(document.title).toBe('StreetBoardman');
  });
});
