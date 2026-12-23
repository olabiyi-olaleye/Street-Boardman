// The sign-up device check is keyed (FEAT-106, ASVS O12).
const crypto = require('crypto');

jest.mock('../../server/middleware/auditLog', () => ({ recordAuditLog: jest.fn() }));
jest.mock('../../server/utils/logger', () => ({ error: jest.fn(), info: jest.fn(), warn: jest.fn() }));

const req = (ip, ua) => ({ ip, headers: { 'user-agent': ua } });

function load(secret) {
  let service;
  jest.isolateModules(() => {
    jest.doMock('../../server/config/env', () => ({ kyc: { hashSecret: secret } }));
    service = require('../../server/services/deviceService');
  });
  return service;
}

describe('computeFingerprint (FEAT-106)', () => {
  it('is an HMAC, not the plain SHA-256 that could be brute-forced', () => {
    const { computeFingerprint } = load('a-test-secret-that-is-long-enough-000');
    const fp = computeFingerprint(req('203.0.113.7', 'Mozilla/5.0'));
    expect(fp).toMatch(/^[0-9a-f]{64}$/);
    expect(fp).not.toBe(crypto.createHash('sha256').update('203.0.113.7::Mozilla/5.0').digest('hex'));
  });

  it('matches for the same device and differs for another, so reuse is still caught', () => {
    const { computeFingerprint } = load('a-test-secret-that-is-long-enough-000');
    expect(computeFingerprint(req('203.0.113.7', 'UA'))).toBe(computeFingerprint(req('203.0.113.7', 'UA')));
    expect(computeFingerprint(req('203.0.113.8', 'UA'))).not.toBe(computeFingerprint(req('203.0.113.7', 'UA')));
  });

  it('depends on the secret, and is not the KYC hash key itself', () => {
    const secret = 'a-test-secret-that-is-long-enough-000';
    const a = load(secret).computeFingerprint(req('203.0.113.7', 'UA'));
    const b = load('another-test-secret-long-enough-0001').computeFingerprint(req('203.0.113.7', 'UA'));
    expect(a).not.toBe(b);
    expect(a).not.toBe(crypto.createHmac('sha256', secret).update('203.0.113.7::UA').digest('hex'));
  });

  it('without a secret it stores nothing and logs an error rather than failing sign-up', () => {
    const logger = require('../../server/utils/logger');
    expect(load(null).computeFingerprint(req('203.0.113.7', 'UA'))).toBeNull();
    expect(logger.error).toHaveBeenCalledWith({ event: 'device_fingerprint.no_key' }, expect.any(String));
  });
});
