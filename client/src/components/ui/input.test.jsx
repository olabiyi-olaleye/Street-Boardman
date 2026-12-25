import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { Input, Textarea } from './input';

// FEAT-092: placeholder text must meet 4.5:1. muted (#4f5e55) on white is
// 6.9:1; any opacity modifier drops it (80% was 4.2:1).
describe('field placeholders', () => {
  it('use full-strength muted text, with no opacity modifier', () => {
    render(<><Input placeholder="e.g. Yaba, Lagos" /><Textarea placeholder="Notes" /></>);
    for (const el of [screen.getByPlaceholderText('e.g. Yaba, Lagos'), screen.getByPlaceholderText('Notes')]) {
      expect(el.className.split(' ')).toContain('placeholder:text-muted');
      expect(el.className).not.toMatch(/placeholder:text-muted\//);
    }
  });
});

// FEAT-110: every PIN/password box has an eye button to show what was typed.
describe('PasswordInput', () => {
  it('starts hidden and toggles with a labelled, pressed-state button', async () => {
    const { PasswordInput } = await import('./input');
    const { fireEvent } = await import('@testing-library/react');
    render(<><label htmlFor="p">PIN</label><PasswordInput id="p" defaultValue="123456" /></>);
    const field = screen.getByLabelText('PIN');
    const toggle = screen.getByRole('button', { name: 'Show PIN' });
    expect(field).toHaveAttribute('type', 'password');
    expect(toggle).toHaveAttribute('type', 'button');
    expect(toggle).toHaveAttribute('aria-pressed', 'false');
    expect(toggle).toHaveAttribute('aria-controls', 'p');

    fireEvent.click(toggle);
    expect(field).toHaveAttribute('type', 'text');
    expect(toggle).toHaveAttribute('aria-pressed', 'true');

    fireEvent.click(toggle);
    expect(field).toHaveAttribute('type', 'password');
  });

  it('says "password" for staff fields', async () => {
    const { PasswordInput } = await import('./input');
    render(<PasswordInput id="s" kind="password" />);
    expect(screen.getByRole('button', { name: 'Show password' })).toBeInTheDocument();
  });
});
