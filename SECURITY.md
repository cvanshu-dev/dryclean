# Security and production readiness

This project is not production-ready until every item below is completed and verified. Do not ship the Expo staff app with a shared admin bearer secret.

## Required before a live shop

- [ ] Replace `ADMIN_API_SECRET` with individual staff accounts, revocable sessions/tokens, and server-enforced roles (owner/admin/staff). Store credentials in platform secure storage; never embed a shop-wide secret in an APK.
- [ ] Enforce shop membership and role authorization on every admin route, including reports, exports, customer lookup, services, scheduling, audit logs, and order mutations.
- [ ] Add database-backed idempotency keys for booking, walk-in order creation, and payment recording. Enforce uniqueness in PostgreSQL and return the original result for retries.
- [ ] Move rate limiting to a shared store. Current process-local buckets reset on deploy and do not coordinate across instances. Trust forwarded IP headers only when set by a known proxy.
- [ ] Make payment verification auditable and reconcile verified payments against the order balance in a transaction. Do not treat client-provided payment status as proof of payment.
- [ ] Configure encrypted automated PostgreSQL backups, retention, and a tested restore procedure.
- [ ] Configure error monitoring, alerting, log retention, and a documented incident/revocation process.
- [ ] Review privacy/retention for customer phone numbers and order history; restrict exports and audit-log access.
- [ ] Configure and test production environment variables, TLS, database connection limits, and deployment rollback.

## Verification gate

Before launch, run from the repository root:

```sh
pnpm install --frozen-lockfile
pnpm --filter @dryclean/db exec prisma validate
pnpm --filter @dryclean/db exec prisma generate
pnpm -r lint
pnpm -r test
pnpm --filter web build
```

The exact package scripts may need adjustment to match the current workspace. Also test the complete booking-to-delivery workflow against a disposable database, including concurrent payment requests, duplicate retries, cross-shop access attempts, and revoked staff credentials.

## Current known limitation

The admin API uses a shared `ADMIN_API_SECRET`. This is suitable only for controlled development/testing; it is not a safe authentication model for a distributed staff app. The in-memory rate limiter is best-effort only. No production build, migration, or end-to-end test is claimed by this document.
