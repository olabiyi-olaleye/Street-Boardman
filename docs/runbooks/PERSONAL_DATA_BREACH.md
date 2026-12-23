# Personal data breach

What to do when personal data may have been exposed, changed, lost or accessed by someone who shouldn't have it (FEAT-095). It covers a leaked database copy or backup, a leaked secret, an account taken over by an attacker, a bug that showed one user's data to another, a stolen laptop with a `.env` file, and a public link to evidence photos.

**The clock starts when we become aware**, not when the breach happened. The Nigeria Data Protection Act 2023, s.40, requires notifying the Nigeria Data Protection Commission (NDPC) **within 72 hours** of becoming aware of a breach that is likely to result in a risk to people's rights and freedoms, and telling affected people without undue delay when the risk is high. Confirm the current rules and the reporting channel with the lawyer when this runbook is first adopted. Until a lawyer has confirmed otherwise, **if unsure whether to notify, prepare the notification anyway**.

## Roles

| Role | Who | Does |
|---|---|---|
| Incident lead | Dev A (backend, infra) | Runs this runbook, decides containment, keeps the timeline |
| Second | Dev B, or whoever is reachable | Checks every step, writes user messages |
| Legal | The company's lawyer, once appointed | Decides on notification, reviews wording |

One person can hold two roles in an emergency, but never sign off their own notification alone.

## 0. Start the record (minute 0)

Open a private document (not a public issue, chat channel or the repository) named `breach-YYYY-MM-DD`. Write down:

- when and how we found out, and who found it;
- the 72-hour deadline as a date and time (Lagos time);
- every action from now on, with the time and who did it.

This record is needed even if we decide not to notify.

## 1. Contain (first hour)

Stop it getting worse, without destroying evidence.

| If | Do |
|---|---|
| A secret leaked (DB URL, JWT secret, Paystack, Termii, KYC key) | Rotate it in Render (or Secrets Manager) and redeploy. Rotating `JWT_*` secrets logs every user out, which is wanted here. **`KYC_HASH_SECRET` is different:** rotating it makes existing BVN/NIN hashes unmatchable. Rotate it only if it leaked, and note that old hashes are then useless. |
| The database password or a backup leaked | Reset the Neon role password, update `DATABASE_URL`/`APP_DATABASE_URL`, redeploy. Check Neon's access log for unknown connections. |
| One account was taken over | Suspend it from Admin → Users. A suspended account's sessions stop working at once. |
| Many accounts at risk | Rotate `JWT_ACCESS_SECRET` and `JWT_REFRESH_SECRET`: every session ends. |
| A bug exposes data | Turn off the route or roll back to the last good deploy in Render. |
| Evidence photos exposed | Since FEAT-089 they need a login; if a photo must go, delete its file and its `Upload` row. |

Don't delete logs, rows or files that show what happened. Copy them into the private record first.

## 2. Assess (by hour 24)

Answer, in the record:

1. **What data?** Use the table below.
2. **Whose, and how many?** Betters, Boardmen, staff; an approximate count is fine at first.
3. **Was it readable?** PINs and passwords are bcrypt hashes; BVN/NIN are HMAC with a key held outside the database (only readable if `KYC_HASH_SECRET` leaked too).
4. **Since when, and is it still happening?**
5. **Likely harm:** fraud on bank accounts, SIM-swap or phishing using phone numbers, people being identified as gamblers, or money moved.

| Data | Where | Sensitivity |
|---|---|---|
| Name, phone number | `User` | Personal; the phone number is the login |
| PIN / password | `User.passwordHash` (bcrypt) | Hashed; force a reset if the hashes leaked |
| BVN / NIN | `KycVerification.valueHash` (HMAC) | High if the key leaked as well |
| Date of birth | `KycVerification.dateOfBirth` | Personal |
| Bank details for withdrawals | `Withdrawal.destination` | Financial |
| Balances, bets, deposits | `Wallet`, `Bet`, `Deposit`, ledger | Financial; also shows gambling activity |
| Feedback text | `Feedback` | Free text, may contain anything |
| Evidence photos | upload storage | May show people and places |
| Sign-up device hash | `User.deviceFingerprint` (cleared after 90 days) | Low |
| Request logs (IP, user agent) | Render logs | Personal |

Also check the money: run `scripts/verify-money.js` against the database. If balances or the ledger were changed, follow the restore drill in [RESTORE_DRILL.md](RESTORE_DRILL.md).

## 3. Decide and notify (before hour 72)

With the lawyer:

- **NDPC:** notify if the breach is likely to result in a risk to people. Find the current reporting channel on [ndpc.gov.ng](https://ndpc.gov.ng); don't rely on a copied address. Expect to describe what happened, the data and the approximate number of people and records, the likely consequences, what we have done and will do, and a contact person. If some facts aren't known yet, send what is known within the deadline and follow up.
- **Affected people:** tell them without undue delay when the risk is high. Use plain words, say what they should do (for example, change PIN, watch for calls asking for codes, tell their bank), and give a contact. Send by in-app notification, and by SMS once Termii is live.
- **Others, where they apply:** Paystack (if payment data is involved), the state gaming regulator (check the licence conditions), and the police if a crime is suspected.

Never put the breach details in a public GitHub issue, a pull request or a group chat.

## 4. Recover and learn (within 2 weeks)

- Fix the cause; add a regression test that fails on the old code.
- Write a short review in the record: timeline, cause, what worked, what to change. No blame.
- Update this runbook and `docs/security/ASVS-L2-REVIEW.md` if anything was missing.

## Practise

Walk through this runbook once before real money goes live, with a made-up scenario (for example: "a `.env` file with the Neon URL was pasted into a public chat"). Time how long each step takes.
