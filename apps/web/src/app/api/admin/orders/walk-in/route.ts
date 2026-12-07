import { NextRequest, NextResponse } from 'next/server';
import { randomBytes } from 'node:crypto';
import { z } from 'zod';
import { db } from '@/lib/db';\nimport {writeAudit} from '@/lib/audit';

const schema = z.object({
  customerName: z.string().trim().min(1).max(100),
  phone: z.string().trim().min(7).max(20),
  pickupAddress: z.string().trim().max(500).default('Walk-in'),
  notes: z.string().trim().max(1000).optional(),
  items: z.array(z.object({ serviceId: z.string().min(1), quantity: z.number().int().positive().max(1000) })).min(1),
});
function authorized(req: NextRequest) {
  const secret = process.env.ADMIN_API_SECRET;
  return !!secret && req.headers.get('authorization') === `Bearer ${secret}`;
}
function normalizePhone(value: string) { return value.replace(/[^\d+]/g, '').replace(/^\+/, ''); }

export async function POST(req: NextRequest) {
  if (!authorized(req)) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const shopId = process.env.SHOP_ID;
  if (!shopId) return NextResponse.json({ error: 'SHOP_ID is not configured' }, { status: 503 });
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  const phone = normalizePhone(parsed.data.phone);
  if (phone.length < 7) return NextResponse.json({ error: 'Invalid phone number' }, { status: 400 });

  const services = await db.service.findMany({
    where: { shopId, active: true, id: { in: parsed.data.items.map(item => item.serviceId) } },
  });
  if (services.length !== new Set(parsed.data.items.map(item => item.serviceId)).size)
    return NextResponse.json({ error: 'One or more services are unavailable' }, { status: 400 });

  const subtotalPaise = parsed.data.items.reduce((sum, item) => {
    const service = services.find(s => s.id === item.serviceId)!;
    return sum + service.pricePaise * item.quantity;
  }, 0);
  const customer = await db.customer.upsert({
    where: { shopId_phone: { shopId, phone } },
    update: { name: parsed.data.customerName },
    create: { shopId, phone, name: parsed.data.customerName },
  });
  const order = await db.order.create({
    data: {
      shopId, customerId: customer.id, trackingToken: randomBytes(32).toString('hex'),
      pickupAddress: parsed.data.pickupAddress, customerNotes: parsed.data.notes,
      subtotalPaise,
      items: { create: parsed.data.items.map(item => ({
        serviceId: item.serviceId, quantity: item.quantity,
        unitPricePaise: services.find(s => s.id === item.serviceId)!.pricePaise,
      })) },
    },
    select: { id: true, trackingToken: true, status: true, subtotalPaise: true },
  });
  await writeAudit({shopId,action:'WALK_IN_ORDER_CREATED',entityType:'Order',entityId:order.id,details:{subtotalPaise}});\n  return NextResponse.json(order, { status: 201 });
}
