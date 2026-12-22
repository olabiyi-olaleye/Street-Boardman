// The worker and single-service mode (FEAT-065) share one list of sweeps,
// so a new sweep can't be started in one and forgotten in the other.
const SWEEPS = ['autoConfirmSweep', 'reconciliationSweep', 'payoutSweep', 'retentionSweep'];

describe('startAllJobs', () => {
  it('starts every sweep in server/jobs exactly once', () => {
    jest.isolateModules(() => {
      const mocks = {};
      for (const name of SWEEPS) {
        mocks[name] = jest.fn();
        jest.doMock(`../../server/jobs/${name}`, () => mocks[name]);
      }
      require('../../server/jobs').startAllJobs();
      for (const name of SWEEPS) expect(mocks[name]).toHaveBeenCalledTimes(1);
    });
  });

  it('covers every sweep file in the folder', () => {
    const files = require('fs')
      .readdirSync(require('path').join(__dirname, '../../server/jobs'))
      .filter((f) => f !== 'index.js')
      .map((f) => f.replace(/\.js$/, ''));
    expect(files.sort()).toEqual([...SWEEPS].sort());
  });
});
