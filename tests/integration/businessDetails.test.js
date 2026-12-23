// Business details for the footer and Contact page (FEAT-103).
const request = require('supertest');
const app = require('../../server/app');
const { resetDatabase, prisma } = require('../helpers/reset');
const { resetAuthLimiter, staffAgent } = require('../helpers/fixtures');

beforeEach(async () => {
  await resetDatabase();
  await resetAuthLimiter();
});

afterAll(async () => {
  await prisma.$disconnect();
});

const info = () => request(app).get('/api/public/info');

describe('Business details (FEAT-103)', () => {
  it('start empty, so nothing invented is shown publicly', async () => {
    expect((await info()).body.business).toEqual({});
    const admin = (await staffAgent('SUPER_ADMIN')).agent;
    expect((await admin.get('/api/admin/settings')).body.business).toEqual({
      businessName: '', businessRcNumber: '', businessLicence: '', businessAddress: '', businessEmail: '', businessPhone: '',
    });
  });

  it('a super admin sets them; only filled fields are public; changes are audited', async () => {
    const { agent: admin, userId } = await staffAgent('SUPER_ADMIN');
    const res = await admin.patch('/api/admin/settings').send({
      business: { businessName: '  Example Ventures Ltd ', businessEmail: 'help@example.com', businessPhone: '' },
    });
    expect(res.status).toBe(200);
    expect(res.body.business.businessName).toBe('Example Ventures Ltd');
    expect((await info()).body.business).toEqual({ businessName: 'Example Ventures Ltd', businessEmail: 'help@example.com' });

    const audit = await prisma.auditLog.findFirst({ where: { action: 'SETTING_UPDATED', entityId: 'business' } });
    expect(audit.actorUserId).toBe(userId);
    expect(audit.afterState).toEqual({ businessName: 'Example Ventures Ltd', businessEmail: 'help@example.com' });

    // Clearing a field hides it again.
    await admin.patch('/api/admin/settings').send({ business: { businessEmail: '' } });
    expect((await info()).body.business).toEqual({ businessName: 'Example Ventures Ltd' });
  });

  it('rejects a bad email or phone and staff without settings rights', async () => {
    const admin = (await staffAgent('SUPER_ADMIN')).agent;
    const bad = await admin.patch('/api/admin/settings').send({ business: { businessEmail: 'not-an-email' } });
    expect(bad.status).toBe(422);
    expect(bad.body.fields).toEqual(['business.businessEmail']);
    expect((await admin.patch('/api/admin/settings').send({ business: { businessPhone: 'call me' } })).status).toBe(422);

    const support = (await staffAgent('SUPPORT')).agent;
    expect((await support.patch('/api/admin/settings').send({ business: { businessName: 'X' } })).status).toBe(403);
    expect((await info()).body.business).toEqual({});
  });
});
