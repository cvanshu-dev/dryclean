# Dryclean Management

Laundry and dry-cleaning booking and shop operations monorepo.

## Apps
- `apps/web`: Next.js customer booking/tracking and admin API
- `apps/staff`: Expo staff operations app (walk-ins, payments, schedules, customer lookup, status updates, WhatsApp click-to-chat; still uses temporary bearer auth)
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
- Admin customer search: `GET /api/admin/customers?q=<name-or-phone>`
- Customer order history: `GET /api/admin/customers/:phone/orders`
- Admin audit log: `GET /api/admin/audit?limit=100`
- WhatsApp click-to-chat payload: `GET /api/admin/orders/:id/whatsapp`
- Pickup/delivery schedule: `PATCH /api/admin/orders/:id/schedule`

Admin routes currently use a shared bearer secret. This is a bootstrap control, **not production-grade staff authentication**. Do not expose the secret in a public client or APK. Before production, replace shared-secret auth with individual staff accounts and role-based authorization; add request throttling and idempotency keys; complete audit coverage; configure backups/retention and monitoring; and perform security review. WhatsApp is click-to-chat only—official API delivery is not implemented. Audit logging currently covers status changes, schedules, walk-in creation and payment recording.

## Important
The repository has not been run through a complete install, migration, build, or end-to-end test in this environment. Do not deploy for live customer use until those checks and security work are completed.
