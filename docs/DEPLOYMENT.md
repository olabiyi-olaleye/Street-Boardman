# Deploying to AWS

Everything runs in **AWS af-south-1 (Cape Town)**, defined in `infra/terraform/` (TASK-039) and deployed by `.github/workflows/deploy.yml` (TASK-040).

```
                 HTTPS (ACM certificate)
 users ──▶ Application Load Balancer ──┬── /api/*, /health ──▶ API tasks (ECS Fargate)  ─┐
           (optional WAF)              └── everything else ──▶ web tasks (nginx + SPA)    │
                                                                                          ├──▶ RDS Postgres 16
                                           worker task (sweeps, payouts) ─────────────────┤    (private subnets,
                                           migrate task (one-off, per deploy) ────────────┘     TLS required)
 Secrets Manager ──▶ injected into tasks at start    CloudWatch ──▶ alarms ──▶ SNS ──▶ email
```

## What it costs (low-cost sizing)

A rough monthly estimate for one environment at the default sizing. **Check the [AWS Pricing Calculator](https://calculator.aws/) for af-south-1 before committing** (prices change, and Cape Town is pricier than US regions):

| Item | Approx. USD / month |
|---|---|
| Load balancer | 20–25 |
| 3 Fargate tasks (0.25 vCPU, 0.5 GB, always on) | 30–40 |
| RDS db.t4g.micro + 20 GB gp3 | 15–25 |
| KMS key, Secrets Manager (8 secrets), CloudWatch logs and alarms | 8–15 |
| **Total** | **≈ 75–105** |

Turning on high availability (`envs/prod.tfvars`): Multi-AZ database (doubles the database line), a second API and web task (+20), a NAT gateway (+35–45) and WAF (+10). That adds roughly 80–120 more. A single migrate task per deploy costs cents.

Running dev and staging all the time multiplies this. Consider `terraform destroy` on dev when it's idle (deletion protection is off there).

## First-time setup

You need: an AWS account, an admin IAM user or SSO session, a domain, and Terraform ≥ 1.10.

**1. State bucket** (once per AWS account):
```bash
cd infra/bootstrap
terraform init && terraform apply
```
Copy the `state_bucket` output into every `infra/terraform/envs/*.backend.hcl`.

**2. Fill in the environment file**, e.g. `envs/dev.tfvars`: `domain_name`, `route53_zone_id` if your domain is in Route 53, and `alert_emails`.

**3. Plan, read it, then apply:**
```bash
cd infra/terraform
terraform init -backend-config=envs/dev.backend.hcl
terraform plan -var-file=envs/dev.tfvars -out=dev.plan
terraform apply dev.plan
```
Without Route 53, the apply waits on the HTTPS certificate. Add the `acm_validation_records` output at your DNS provider, then point `domain_name` at `load_balancer_dns`.

The services start with the image tag `bootstrap`, which doesn't exist yet. They'll keep retrying until the first deploy in step 5. That's expected.

**4. GitHub Environment.** In the repo, go to Settings → Environments → create `dev` (and later `staging`, `prod`), and add each key from `terraform output github_environment_variables` as an environment **variable**. These are not secrets, and no AWS keys are needed (OIDC). For `prod`, add required reviewers.

**5. First deploy:** Actions → Deploy → Run workflow → `dev`. After this, merges to `main` deploy to dev automatically once CI passes.

**6. Create the first admin.** The seed script refuses to run in production. Run the bootstrap script as a one-off task using the migrate task definition, which holds the owner credentials:
```bash
aws ecs run-task --cluster streetboardman-dev --task-definition streetboardman-dev-migrate \
  --launch-type FARGATE --network-configuration "awsvpcConfiguration={subnets=[<ECS_SUBNETS>],securityGroups=[<ECS_SECURITY_GROUP>],assignPublicIp=ENABLED}" \
  --overrides '{"containerOverrides":[{"name":"migrate","command":["node","scripts/create-admin.js"],
    "environment":[{"name":"ADMIN_PHONE","value":"080..."},{"name":"ADMIN_NAME","value":"..."},{"name":"ADMIN_PASSWORD","value":"<12+ chars>"}]}]}'
```
Log in at `https://<domain>`. The staff security gate sends you straight to set up MFA.

**7. Confirm the alarm emails.** Each address in `alert_emails` gets an SNS confirmation link.

## Deploys and migrations

The deploy workflow builds images → registers task definitions → **runs migrations and stops there if they fail** → rolls out the API, worker and web, and waits until they're healthy. ECS rolls a deploy back by itself if the new tasks never become healthy.

Old and new code run **side by side for a few minutes** during every rollout, so every migration must work with both:

- **Expand, then contract.** Add a column (nullable, or with a default) in one release and start using it; remove the old column in a *later* release, once nothing reads it.
- **Never rename a column or table in one step.** Add the new one, copy the data, switch the code over, then drop the old one in a later release.
- Big backfills go in their own step, not inside a schema migration.

## Secrets (TASK-033)

All secrets live in Secrets Manager under `streetboardman-<env>/…`, encrypted with the project KMS key, and are injected as environment variables when a task starts. The app code is the same as local development. The API and worker receive only the **restricted** database role; the owner credentials go to the migrate task alone.

**Paystack keys** (needed when switching to `APP_MODE=PRODUCTION`): Terraform creates the slots with random placeholders and never overwrites them afterwards. Paste the real values in, then redeploy:
```bash
aws secretsmanager put-secret-value --secret-id streetboardman-prod/paystack-secret-key --secret-string 'sk_live_...'
aws secretsmanager put-secret-value --secret-id streetboardman-prod/paystack-webhook-secret --secret-string '...'
```

**KYC hash key** (`KYC_HASH_SECRET`, FEAT-087): keys the BVN/NIN hashes and the sign-up device check. Terraform fills the slot with a random value once and never overwrites it, which is right for a fresh database. If you move an existing database in (for example from Render), paste that environment's value in **before** the first deploy, or every stored ID hash stops matching:
```bash
aws secretsmanager put-secret-value --secret-id streetboardman-prod/kyc-hash-secret --secret-string '<the old value>'
```
Never change it after real IDs have been verified.

**SMS (Termii)**, for OTPs and notifications (won bets, cancellations, withdrawals). Not in Terraform yet: a random placeholder key would make a DEMO environment call Termii and fail. When you have a Termii account and an approved sender ID, add the key as a secret and pass it to the API and worker as `TERMII_API_KEY` (plus `TERMII_SENDER_ID`). Without it, DEMO logs messages instead of sending them and PRODUCTION refuses to send (OTP requests return 501). Notifications are queued in the `Notification` table and sent by the worker every minute, with up to 5 attempts; one that still fails is marked `FAILED` and raises an error-tracking alert.

**Evidence photos.** On AWS they go to a private, KMS-encrypted, versioned S3 bucket (`infra/terraform/uploads.tf`; `UPLOAD_STORAGE=s3`, set on the tasks). Only the API's task role can reach it, and only under `evidence/`; photos are always served through the API. On a single server (Oracle, local Docker) they stay on disk in the `uploads` volume (`UPLOAD_DIR`), which `ops/backup.sh` backs up.

**Data protection (FEAT-060).** Policy versions live in `server/config/constants.js` (`POLICY_VERSIONS`); bumping one asks every user to accept again. `REQUIRE_POLICY_CONSENT=true` blocks betting and deposits until they have; leave it `false` until the client's sign-up and re-consent screens send consent. The worker deletes expired login codes after 7 days, delivered notifications after 180 days, pilot feedback after 365 days, sign-up device hashes (IP + browser) after 90 days, and evidence photos never attached to a result within 7 days (03:30 daily). Deleted accounts are anonymised, not removed: bets, deposits, withdrawals and the ledger are financial records kept for audit and AML. A suspected personal-data breach follows [`runbooks/PERSONAL_DATA_BREACH.md`](runbooks/PERSONAL_DATA_BREACH.md) (72-hour NDPC deadline).

**Rotating a secret.** It's manual on purpose: automatic rotation would sign every user out at random times.
- *JWT secrets:* taint and re-apply, then redeploy. Everyone is signed out and logs in again. Do it at a quiet hour and after any suspected leak.
  `terraform apply -var-file=envs/prod.tfvars -replace='random_password.jwt["access"]'` (and/or `refresh`, `mfa-challenge`)
- *Database passwords:* `-replace='random_password.db_app'` (or `db_owner`). Then **run a deploy**: its migrate step resets the app role's password from the new secret before the services restart.

Terraform state contains these generated values, which is why the state bucket is private, KMS-encrypted and versioned. Limit who can read it.

## Backups (TASK-044)

RDS keeps daily snapshots and allows **point-in-time recovery to any second** within `db_backup_retention_days`: 3 days in dev, 7 in staging, 14 in prod. Prod also keeps a final snapshot if the database is ever deleted, and has deletion protection.

A backup is only proven by restoring it. Run the drill in [`runbooks/RESTORE_DRILL.md`](runbooks/RESTORE_DRILL.md) after the first prod deploy and then quarterly.

## Monitoring (TASK-043)

The CloudWatch dashboard (`terraform output dashboard_url`) and these alarms email `alert_emails`:

| Alarm | Fires when | First thing to check |
|---|---|---|
| PayoutRetriesExhausted | a payout failed 3 times | worker logs for the `competitionId`; winners are waiting |
| ReconciliationMismatch | nightly wallet ≠ ledger, or Paystack ≠ our deposits/payouts (or Paystack unreachable) | worker log `daily_reconciliation`: mismatched `walletId`s, or `providerSettlement.problems` (credited without a charge, amount or status mismatch). Lost-webhook deposits are credited automatically and audited as `DEPOSIT_CREDITED_BY_RECONCILIATION`. Treat a mismatch as an incident |
| WorkerHeartbeatMissing | no sweep ticks for 10 min | worker service events: crashed, or can't reach the DB |
| SweepFailed | sweep errors 3 periods running | worker logs (`event: sweep_failed`) |
| AccountLocked | ≥ 20 lockouts in 15 min | likely credential stuffing; consider `enable_waf` |
| ApiErrors / Api5xx | bursts of unhandled errors | API logs or Sentry, by `requestId` |
| PayoutTransferStuck | a withdrawal still unresolved 30+ min after sending | worker log `payout_transfer_stuck` for the `withdrawalId`; check the transfer in the Paystack dashboard. Never edit a `PROCESSING` withdrawal by hand |
| PayoutFloatLow | Paystack balance < pending withdrawals + `PAYOUT_FLOAT_ALERT_NGN` | top up the Paystack balance; `GET /api/admin/payouts/float` shows the numbers |
| LostWebhookDeposits | reconciliation credited deposits whose webhook never came | Paystack dashboard: webhook URL `/api/deposits/paystack/webhook` and secret |
| NotificationGaveUp | a notification failed 5 times | worker log `notification_send_failed`; the `lastError` on the `Notification` row |
| SmsSendFailures | 20+ SMS failures in 5 min | Termii status, credit balance, `TERMII_API_KEY` |
| ApiUnhealthy | an API task failing health checks | ECS service events |
| ApiLatencyP95 | p95 > 1 s for 15 min | DB CPU and lock waits (see docs/LOAD_TESTING.md) |
| DbCpu / DbStorage / DbConnections | database under pressure | Performance Insights in the RDS console |

Every log line is JSON with a `requestId` (or `job` and `tickId` for the worker), so a Sentry issue or a user's error reference leads straight to the matching log lines in CloudWatch Logs Insights:
```
fields @timestamp, level, msg, @message | filter requestId = "<id from the error>" | sort @timestamp
```

When one of these alarms actually fires, [`runbooks/ON_CALL.md`](runbooks/ON_CALL.md) has the severity, incident flow, and per-alarm notes this table doesn't cover.

## Free demo from a PC (FEAT-063)

While there is no hosting budget, the DEMO can run on any PC with Docker and be shared through a free Cloudflare quick tunnel: no account, no card, no router changes. It uses the same single-server stack as `docker-compose.oracle.yml` (fresh secrets, staff two-factor enforced, nginx bound to `127.0.0.1`, so the tunnel is the only way in).

```bash
ops/tunnel-demo.sh init    # once: secrets + demo logins in ~/streetboardman-demo (outside the repo)
ops/tunnel-demo.sh start   # every time; prints the public link; keep the window open
```

Needs `cloudflared` on PATH (or in `~/streetboardman-demo`). Limits, which are fine for a small pilot and not beyond it:

- The site is up only while the PC is awake, Docker is running and the `start` window is open.
- The link is random and changes on every `start`; `start` updates `CLIENT_ORIGIN` to match. A brand-new link can take a few minutes to resolve.
- Data lives in the `sbdemo` Docker volumes on that PC. It is seeded once (`~/streetboardman-demo/.seeded`), so restarts keep testers' data.

## Free always-on demo: one web service + free Postgres (FEAT-065)

When the pilot needs to stay up without a PC, the whole app can run as **one** Node web service, the shape free tiers offer (for example Render's free web service plus a free Neon Postgres). Two settings make the API do the work nginx and the worker do elsewhere:

| Variable | Effect |
|---|---|
| `SERVE_CLIENT_DIR=client/dist` | The API serves the built SPA, with nginx's page headers (CSP, `no-cache` on `index.html`, year-long cache on `/assets`). |
| `RUN_JOBS_IN_API=true` | The API runs the scheduled sweeps (auto-confirm, payouts, reconciliation, retention) instead of a separate worker. |

Both are off by default; Docker, compose and AWS are unchanged. Free tiers change often, so check the current limits first. The settings below run the pilot demo on Render's free web service with a free Neon database (Frankfurt for both, the closest region to Nigeria), live since 23 December 2026.

**Database (e.g. Neon).** Create a Postgres database (Neon's free plan gave Postgres 18, and the migrations run unchanged on it) and copy its **direct** connection string, the host without `-pooler`, with `sslmode=require`. On a single free database the owner role runs both migrations and the app, so set `DATABASE_URL` and `APP_DATABASE_URL` to the same value; the least-privilege role (`prisma/roles.sql`) returns on AWS.

**Web service (e.g. Render, Node runtime, not Docker).** The repo is private, so its owner has to let the host's GitHub app read it.

- Build: `npm ci --include=dev && npx prisma generate && npm ci --prefix client --include=dev && npm run build --prefix client`
- Start: `npx prisma migrate deploy && node server/index.js`
- Health check path: **leave it empty**. With `/health` set, Render's internal deploy check timed out after 15 minutes and failed the deploy, although the app was listening on `PORT` and answered `/health` publicly in under a second once the check was removed. Render still restarts a crashed instance without it.
- Environment: `NODE_VERSION=22`, `NODE_ENV=production`, `APP_MODE=DEMO`, `SERVE_CLIENT_DIR=client/dist`, `RUN_JOBS_IN_API=true`, `CLIENT_ORIGIN=https://<service>.onrender.com`, `TRUST_PROXY_HOPS=3` (see below), `DATABASE_URL`, `APP_DATABASE_URL`, and three different `openssl rand -hex 32` values for `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`, `JWT_MFA_CHALLENGE_SECRET`.
- After the first deploy, and after any change to `TRUST_PROXY_HOPS`, check it. The surest way: open a few pages yourself, look up your own public IP (any "what is my IP" site), and search the service's logs for it. Each request line has `req.clientIp`, the IP the app uses for rate limits; it should be yours. `req.remoteAddress` is always the proxy, so ignore it. The header check below is a quick outside test.

#### Check the proxy setting

Rate limits are counted per the client IP the app trusts, and every `/api` response reports the counter in `RateLimit-Remaining`. From one computer:

```bash
u=https://<service>.onrender.com/api/public/info
for i in $(seq 1 12); do curl -s -D - -o /dev/null "$u" | grep -i "^ratelimit-remaining"; done
for i in 1 2 3; do curl -s -D - -o /dev/null -H "X-Forwarded-For: 198.51.100.$i" "$u" | grep -i "^ratelimit-remaining"; done
```

- **Correct:** the first 12 count down steadily by one, and the forged requests carry on the same count.
- **Too few hops:** the count jumps back up now and then. The app is seeing rotating proxy addresses, so all users share a few buckets and can lock each other out of logging in. Raise `TRUST_PROXY_HOPS` by one and check again.
- **Too many hops:** each forged address starts a fresh count, so anyone can dodge rate limits by sending the header. Lower it by one.

The header check proves the setting is not spoofable (forged addresses must never start a fresh count), but it cannot prove every visitor gets their own count: two app instances each keep their own counters, which also makes the count jump. Use the `clientIp` log check for that.

On the Render demo (checked 2026-12-23) the right value is `3`. A request passes the visitor's address through Cloudflare, then Render's load balancer, then a local proxy inside the service (`remoteAddress` is `::1`). With `1` or `2` the logged `clientIp` was a Cloudflare address (`172.69.x.x`, `172.70.x.x`), and the count jumped because requests reach the app through more than one Cloudflare server, each with its own counter. With `3` the count runs down steadily and forged addresses carry on the same count. Do not use `4`: it would trust an address the visitor can forge. Render could change this chain, so rerun both checks if the jumps come back.

**Demo accounts.** Seed once from your PC against the new database: `DATABASE_URL=<connection string> NODE_ENV=production ALLOW_PROD_SEED=true SEED_ADMIN_PASSWORD=… SEED_BOARDMAN_PASSWORD=… SEED_BETTER_PASSWORD=… npm run seed` (fresh random passwords; the admin's needs 12+ characters and two-factor is enforced at first login).

**What a free tier costs you in behaviour:**

- The service sleeps when idle; the first visit after that can take up to about a minute, and sweeps pause while it sleeps (fine in DEMO).
- Don't keep it awake with an uptime pinger. While awake, the in-process sweeps query the database every minute, so the database never suspends either. Awake all month uses about 180 compute-hours, well over Neon's free 100.
- The disk is wiped on every restart, so evidence photos (`UPLOAD_DIR`) don't survive. Disputes still work; the photos are lost.
- One instance only. More than one would each run the sweeps; the advisory locks keep that correct, but it's wasted work.
