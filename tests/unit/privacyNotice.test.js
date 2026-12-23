// The pilot privacy notice (FEAT-104) states retention periods and other
// facts about the code. Read both as text (no database needed) so a change
// to retention without a matching change to the notice fails here.
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..', '..');
const read = (p) => fs.readFileSync(path.join(root, p), 'utf8');
const notice = read('client/src/legal/privacy.js');
const privacy = read('server/services/privacyService.js');
const constant = (name) => Number(privacy.match(new RegExp(`const ${name} = (\\d+);`))[1]);

describe('Pilot privacy notice matches the code (FEAT-104)', () => {
  it.each([
    ['OTP_RETENTION_DAYS', (n) => `One-time codes: deleted ${n} days after they expire.`],
    ['NOTIFICATION_RETENTION_DAYS', (n) => `Notifications: deleted after ${n} days.`],
    ['FEEDBACK_RETENTION_DAYS', (n) => `Feedback messages: deleted after ${n / 365 * 12} months.`],
    ['DEVICE_FINGERPRINT_RETENTION_DAYS', (n) => `The sign-up device check: cleared ${n} days after you sign up.`],
  ])('%s', (name, sentence) => {
    expect(notice).toContain(sentence(constant(name)));
  });

  it('names exactly the login cookies the server sets', () => {
    const cookies = read('server/config/constants.js').match(/COOKIE_NAMES: \{([^}]*)\}/)[1].match(/'[^']+'/g);
    expect(notice).toContain(`The app uses ${cookies.length === 2 ? 'two' : cookies.length} cookies, only to keep you logged in.`);
  });

  it('is labelled a draft until a lawyer approves it', () => {
    expect(notice).toMatch(/status: 'draft'/);
    expect(notice).toContain('Pilot notice — draft pending legal review');
  });
});
