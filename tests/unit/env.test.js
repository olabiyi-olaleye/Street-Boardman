// TASK-008: production must never start with a missing, default, or short
// JWT secret. Each case reloads config/env.js fresh with a controlled
// process.env so we can assert the throw without polluting other tests.
describe('config/env — JWT secret fail-fast in production (TASK-008)', () => {
  const ORIGINAL_ENV = process.env;

  beforeEach(() => {
    jest.resetModules();
    process.env = { ...ORIGINAL_ENV };
  });

  afterAll(() => {
    process.env = ORIGINAL_ENV;
  });

  function loadEnv() {
    return require('../../server/config/env');
  }

  it('throws when JWT_ACCESS_SECRET is still the development default in production', () => {
    process.env.NODE_ENV = 'production';
    delete process.env.JWT_ACCESS_SECRET;
    process.env.JWT_REFRESH_SECRET = 'a'.repeat(40);
    expect(loadEnv).toThrow(/JWT_ACCESS_SECRET/);
  });

  it('throws when JWT_REFRESH_SECRET is shorter than 32 characters in production', () => {
    process.env.NODE_ENV = 'production';
    process.env.JWT_ACCESS_SECRET = 'a'.repeat(40);
    process.env.JWT_REFRESH_SECRET = 'too-short';
    expect(loadEnv).toThrow(/JWT_REFRESH_SECRET/);
  });

  it('throws when JWT_MFA_CHALLENGE_SECRET is still the development default in production', () => {
    process.env.NODE_ENV = 'production';
    process.env.JWT_ACCESS_SECRET = 'a'.repeat(40);
    process.env.JWT_REFRESH_SECRET = 'b'.repeat(40);
    delete process.env.JWT_MFA_CHALLENGE_SECRET;
    expect(loadEnv).toThrow(/JWT_MFA_CHALLENGE_SECRET/);
  });

  it('starts fine in production with three distinct, long secrets', () => {
    process.env.NODE_ENV = 'production';
    process.env.JWT_ACCESS_SECRET = 'a'.repeat(40);
    process.env.JWT_REFRESH_SECRET = 'b'.repeat(40);
    process.env.JWT_MFA_CHALLENGE_SECRET = 'c'.repeat(40);
    expect(loadEnv).not.toThrow();
  });

  it('still allows the development defaults outside production', () => {
    process.env.NODE_ENV = 'development';
    delete process.env.JWT_ACCESS_SECRET;
    delete process.env.JWT_REFRESH_SECRET;
    expect(loadEnv).not.toThrow();
  });
});

describe('config/env — staff security enforcement date', () => {
  const ORIGINAL_ENV = process.env;

  beforeEach(() => {
    jest.resetModules();
    process.env = { ...ORIGINAL_ENV };
  });

  afterAll(() => {
    process.env = ORIGINAL_ENV;
  });

  const loadEnv = () => require('../../server/config/env');
  const prodSecrets = () => {
    process.env.JWT_ACCESS_SECRET = 'a'.repeat(40);
    process.env.JWT_REFRESH_SECRET = 'b'.repeat(40);
    process.env.JWT_MFA_CHALLENGE_SECRET = 'c'.repeat(40);
  };

  it('is enforced immediately in production when unset', () => {
    process.env.NODE_ENV = 'production';
    prodSecrets();
    delete process.env.STAFF_SECURITY_ENFORCED_FROM;
    expect(loadEnv().staffSecurityEnforcedFrom.getTime()).toBe(0);
  });

  it('is off outside production when unset', () => {
    process.env.NODE_ENV = 'development';
    delete process.env.STAFF_SECURITY_ENFORCED_FROM;
    expect(loadEnv().staffSecurityEnforcedFrom).toBeNull();
  });

  it('accepts a grace-period date and rejects nonsense', () => {
    process.env.NODE_ENV = 'production';
    prodSecrets();
    process.env.STAFF_SECURITY_ENFORCED_FROM = '2026-11-01';
    expect(loadEnv().staffSecurityEnforcedFrom.toISOString()).toBe('2026-11-01T00:00:00.000Z');

    jest.resetModules();
    process.env.STAFF_SECURITY_ENFORCED_FROM = 'next month';
    expect(loadEnv).toThrow(/STAFF_SECURITY_ENFORCED_FROM/);
  });
});

// TASK-032: session cookies must never end up SameSite=None without also
// being Secure — browsers silently drop that combination, which looks
// like a working login followed by every request being unauthenticated.
describe('config/env — cookie SameSite/Secure derivation (TASK-032)', () => {
  const ORIGINAL_ENV = process.env;

  beforeEach(() => {
    jest.resetModules();
    process.env = { ...ORIGINAL_ENV };
  });

  afterAll(() => {
    process.env = ORIGINAL_ENV;
  });

  function loadEnv() {
    return require('../../server/config/env');
  }

  it('defaults to SameSite=Lax and not Secure outside production', () => {
    process.env.NODE_ENV = 'development';
    delete process.env.COOKIE_SAME_SITE;
    const env = loadEnv();
    expect(env.cookies.sameSite).toBe('lax');
    expect(env.cookies.secure).toBe(false);
    // Browsers drop __Host- cookies over plain HTTP, so dev keeps plain names.
    expect(env.cookies.names).toEqual({ access: 'sb_access', refresh: 'sb_refresh' });
  });

  it('is Secure in production even with the default SameSite=Lax', () => {
    process.env.NODE_ENV = 'production';
    process.env.JWT_ACCESS_SECRET = 'a'.repeat(40);
    process.env.JWT_REFRESH_SECRET = 'b'.repeat(40);
    process.env.JWT_MFA_CHALLENGE_SECRET = 'c'.repeat(40);
    delete process.env.COOKIE_SAME_SITE;
    const env = loadEnv();
    expect(env.cookies.sameSite).toBe('lax');
    expect(env.cookies.secure).toBe(true);
    expect(env.cookies.names).toEqual({ access: '__Host-sb_access', refresh: '__Host-sb_refresh' });
  });

  it('forces Secure whenever SameSite=None, even outside production', () => {
    process.env.NODE_ENV = 'development';
    process.env.COOKIE_SAME_SITE = 'none';
    const env = loadEnv();
    expect(env.cookies.sameSite).toBe('none');
    expect(env.cookies.secure).toBe(true);
    expect(env.cookies.names.access).toBe('__Host-sb_access');
  });

  it('rejects an invalid COOKIE_SAME_SITE value at startup', () => {
    process.env.NODE_ENV = 'development';
    process.env.COOKIE_SAME_SITE = 'sometimes';
    expect(loadEnv).toThrow(/COOKIE_SAME_SITE/);
  });
});

// dotenv 17+ logs "injected env (N) from .env" on every config() call
// unless told not to. The API's output is a structured pino stream, so a
// stray plain-text line on every start is noise in CloudWatch.
describe('config/env — loading .env is silent', () => {
  afterEach(() => {
    jest.restoreAllMocks();
    jest.resetModules();
  });

  it('writes nothing to stdout or stderr', () => {
    jest.resetModules();
    const stderr = jest.spyOn(process.stderr, 'write').mockImplementation(() => true);
    const stdout = jest.spyOn(process.stdout, 'write').mockImplementation(() => true);
    const log = jest.spyOn(console, 'log').mockImplementation(() => {});
    const info = jest.spyOn(console, 'info').mockImplementation(() => {});
    require('../../server/config/env');
    for (const spy of [stderr, stdout, log, info]) expect(spy).not.toHaveBeenCalled();
  });
});

// FEAT-087: the BVN/NIN hash key. A weak key is refused at start; a
// missing one switches ID checks off instead of taking the app down.
describe('config/env — KYC_HASH_SECRET (FEAT-087)', () => {
  const ORIGINAL_ENV = process.env;
  const prod = () => {
    process.env.NODE_ENV = 'production';
    process.env.JWT_ACCESS_SECRET = 'a'.repeat(40);
    process.env.JWT_REFRESH_SECRET = 'b'.repeat(40);
    process.env.JWT_MFA_CHALLENGE_SECRET = 'c'.repeat(40);
  };

  beforeEach(() => {
    jest.resetModules();
    process.env = { ...ORIGINAL_ENV };
    delete process.env.KYC_HASH_SECRET;
  });

  afterAll(() => {
    process.env = ORIGINAL_ENV;
  });

  const loadEnv = () => require('../../server/config/env');

  it('is null in production when unset, so ID checks switch off', () => {
    prod();
    expect(loadEnv().kyc.hashSecret).toBeNull();
  });

  it('refuses a short key in production', () => {
    prod();
    process.env.KYC_HASH_SECRET = 'short';
    expect(loadEnv).toThrow(/KYC_HASH_SECRET/);
  });

  it('refuses the development key in production', () => {
    prod();
    process.env.KYC_HASH_SECRET = 'dev-kyc-hash-secret';
    expect(loadEnv).toThrow(/KYC_HASH_SECRET/);
  });

  it('uses a long key in production, and a development key elsewhere', () => {
    prod();
    process.env.KYC_HASH_SECRET = 'k'.repeat(40);
    expect(loadEnv().kyc.hashSecret).toBe('k'.repeat(40));
    jest.resetModules();
    process.env.NODE_ENV = 'test';
    delete process.env.KYC_HASH_SECRET;
    expect(loadEnv().kyc.hashSecret).toBe('dev-kyc-hash-secret');
  });
});
