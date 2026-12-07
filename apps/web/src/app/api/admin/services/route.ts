import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { db } from '@/lib/db';

function authorized(req: NextRequest) {
  const secret = process.env.ADMIN_API_SECRET;
  return !!secret && req.headers.get('authorization') === `Bearer ${secret}`;
}
const serviceSchema = z.object({
  name: z.string().trim().min(2).max(80),
  description: z.string().trim().max(500).optional(),
  unit: z.string().trim().min(1).max(24).default('item'),
  pricePaise: z.number().int().nonnegative(),
  active: z.boolean().default(true),
});

export async function GET(req: NextRequest) {
  if (!authorized(req)) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const shopId = process.env.SHOP_ID;
  if (!shopId) return NextResponse.json({ error: 'SHOP_ID is not configured' }, { status: 503 });
  const services = await db.service.findMany({ where: { shopId }, orderBy: { name: 'asc' } });
  return NextResponse.json(services);
}

export async function POST(req: NextRequest) {
  if (!authorized(req)) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const shopId = process.env.SHOP_ID;
  if (!shopId) return NextResponse.json({ error: 'SHOP_ID is not configured' }, { status: 503 });
  const parsed = serviceSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  const service = await db.service.upsert({
    where: { shopId_name: { shopId, name: parsed.data.name } },
    update: parsed.data,
    create: { shopId, ...parsed.data },
  });
  return NextResponse.json(service, { status: 201 });
}
