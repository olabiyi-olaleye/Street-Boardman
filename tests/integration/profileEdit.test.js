// FEAT-109: editing your own profile from the app.
const { resetDatabase, prisma } = require('../helpers/reset');
const { resetAuthLimiter, fundedBetter, approvedBoardman } = require('../helpers/fixtures');

beforeEach(async () => {
  await resetDatabase();
  await resetAuthLimiter();
});

afterAll(async () => {
  await prisma.$disconnect();
});

const edit = (agent, body) => agent.patch('/api/users/me').send(body);

describe('Profile edit (FEAT-109)', () => {
  it('lets a Better change their name, and audits it', async () => {
    const b = await fundedBetter(0);
    const res = await edit(b.agent, { fullName: '  Ada Lovelace ' });
    expect(res.status).toBe(200);
    expect(res.body.user.fullName).toBe('Ada Lovelace');

    const [log] = await prisma.auditLog.findMany({ where: { action: 'PROFILE_NAME_CHANGED', entityId: b.userId } });
    expect(log.beforeState).toEqual({ fullName: 'Ada Better' });
    expect(log.afterState).toEqual({ fullName: 'Ada Lovelace' });
  });

  it('locks the name once the ID is verified, but saving the same name is fine', async () => {
    const b = await fundedBetter(0);
    await prisma.user.update({ where: { id: b.userId }, data: { kycTier: 'TIER_1' } });

    const res = await edit(b.agent, { fullName: 'Someone Else' });
    expect(res.status).toBe(409);
    expect(res.body.code).toBe('NAME_LOCKED');
    expect((await prisma.user.findUnique({ where: { id: b.userId } })).fullName).toBe('Ada Better');

    expect((await edit(b.agent, { fullName: 'Ada Better' })).status).toBe(200);
  });

  it('lets a Boardman change their business location, and audits it', async () => {
    const bm = await approvedBoardman();
    const res = await edit(bm.agent, { businessLocation: 'Ibadan, Bodija' });
    expect(res.status).toBe(200);
    expect(res.body.boardmanProfile.businessLocation).toBe('Ibadan, Bodija');

    const [log] = await prisma.auditLog.findMany({ where: { action: 'PROFILE_LOCATION_CHANGED', entityId: bm.profileId } });
    expect(log.beforeState).toEqual({ businessLocation: 'Lagos' });
    expect(log.afterState).toEqual({ businessLocation: 'Ibadan, Bodija' });
  });

  it('refuses a location for a Better and a too-short name', async () => {
    const b = await fundedBetter(0);
    expect((await edit(b.agent, { businessLocation: 'Lagos' })).status).toBe(422);
    const short = await edit(b.agent, { fullName: 'A' });
    expect(short.status).toBe(422);
    expect(short.body.fields).toEqual(['fullName']);
  });

  it('needs a login', async () => {
    const request = require('supertest');
    const app = require('../../server/app');
    expect((await request(app).patch('/api/users/me').send({ fullName: 'Nobody Here' })).status).toBe(401);
  });
});
