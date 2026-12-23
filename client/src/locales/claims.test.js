import { describe, it, expect } from 'vitest';

// FEAT-088: wording the compliance audit flagged. "Honest" and custody
// claims ("held by the platform") can't be backed up yet, and the help text
// pointed at a footer and support line that don't exist. Changing any of
// these back needs a lawyer's sign-off, not just a copy edit.
const files = import.meta.glob('./en/*.json', { eager: true, import: 'default' });
const strings = (node) => (typeof node === 'string' ? [node] : Object.values(node).flatMap(strings));

describe('unsupported claims stay out of the copy (FEAT-088)', () => {
  const all = Object.values(files).flatMap(strings);

  it.each([/honest/i, /held by the platform/i, /every naira/i, /app footer/i, /support line/i])('no string matches %s', (pattern) => {
    expect(all.filter((s) => pattern.test(s))).toEqual([]);
  });

  it('checks the real locale files', () => {
    expect(all.length).toBeGreaterThan(200);
  });
});
