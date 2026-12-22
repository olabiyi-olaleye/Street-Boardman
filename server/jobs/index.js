// Every scheduled sweep, started in one place so the worker (TASK-022) and
// the API's single-service mode (FEAT-065) can never drift apart. The
// advisory lock in each job is what stops two processes double-running a
// tick, so starting these in more than one process stays safe.
const startAutoConfirmSweep = require('./autoConfirmSweep');
const startReconciliationSweep = require('./reconciliationSweep');
const startPayoutSweep = require('./payoutSweep');
const startRetentionSweep = require('./retentionSweep');

function startAllJobs() {
  startAutoConfirmSweep();
  startReconciliationSweep();
  startPayoutSweep();
  startRetentionSweep();
}

module.exports = { startAllJobs };
