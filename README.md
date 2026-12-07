# Dryclean Management

Laundry and dry-cleaning booking and shop operations monorepo.

## Apps
- `apps/web`: Next.js customer booking/tracking and admin API
- `apps/staff`: Expo staff app scaffold (not yet connected for production use)
- `packages/database`: Prisma schema, migrations and seed

## Local setup
1. Install Node.js 20+ and pnpm 9.
2. Copy `apps/web/.env.example` to `apps/web/.env` and configure:
   - `DATABASE_URL`: PostgreSQL connection string
   - `SHOP_ID`: stable ID for the shop (for example `lucknow-shop`)
   - `SHOP_NAME`: display name used by seed
   - `ADMIN_API_SECRET`: long random secret; temporary bearer-token protection for admin endpoints
3. Install dependencies: `pnpm install`.
4. Generate Prisma client: `pnpm --filter database db:generate`.
5. Create/apply a migration in development: `pnpm --filter database db:dev --name init`. For deployed environments, commit migrations and run `pnpm --filter database db:migrate`.
6. Seed the configured shop and starter services: `pnpm --filter database db:seed`.
7. Start the web app: `pnpm dev`.

## Implemented API routes
- Public guest booking: `POST /api/bookings`
- Public tracking by unguessable token: `GET /api/track/:token`
- Admin order listing: `GET /api/admin/orders`
- Admin status change: `PATCH /api/admin/orders/:id/status`
- Admin payment record: `POST /api/admin/orders/:id/payments`
- Admin service list/upsert: `GET|POST /api/admin/services`
- Admin walk-in order: `POST /api/admin/orders/walk-in`
- Admin summary report: `GET /api/admin/reports?from=<ISO>&to=<ISO>`

Admin routes currently use a shared bearer secret. This is a bootstrap control, **not production-grade staff authentication**. Do not expose the secret in a public client or APK. Proper staff identity, sessions/roles, audit trail, rate limiting, transactional payment reconciliation, pickup/delivery assignment, WhatsApp integration and operational UI remain to be completed.

## Important
The repository has not been run through a complete install, migration, build, or end-to-end test in this environment. Do not deploy for live customer use until those checks and security work are completed.
