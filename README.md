# Dryclean Management

Laundry and dry-cleaning booking and shop operations monorepo.

## Apps
- `apps/web`: Next.js customer booking/tracking and admin API
- `apps/staff`: Expo staff operations app (walk-ins, payments, schedules, customer lookup, status updates, WhatsApp click-to-chat; still uses temporary bearer auth)
- `packages/database`: Prisma schema, migrations and seed

## Local setup
1. Install Node.js 20+ and npm (included with Node.js).
2. Copy `apps/web/.env.example` to both `apps/web/.env` and `packages/database/.env`, then configure the required values in each. Prisma loads the database package’s `.env`; the web app needs its own environment file.
   - `DATABASE_URL`: PostgreSQL connection string
   - `SHOP_ID`: stable ID for the shop (for example `lucknow-shop`)
   - `SHOP_NAME`: display name used by seed
   - `ADMIN_API_SECRET`: long random secret; temporary bearer-token protection for admin endpoints
3. Install dependencies: `npm install`.
4. Generate Prisma client: `npm run db:generate --workspace=database`.
5. Create/apply a migration in development: `npm run db:dev --workspace=database -- --name init`. For deployed environments, commit migrations and run `npm run db:migrate --workspace=database`.
6. Seed the configured shop and starter services: `npm run db:seed --workspace=database`.
7. Start the web app: `npm run dev`.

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
