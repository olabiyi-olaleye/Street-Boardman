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
