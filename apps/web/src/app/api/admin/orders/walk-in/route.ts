import { NextRequest, NextResponse } from 'next/server';
import { randomBytes } from 'node:crypto';
import { z } from 'zod';
import { db } from '@/lib/db';
import { writeAudit } from '@/lib/audit';

const schema = z.object({
  customerName: z.string().trim().min(1).max(100),
  phone: z.string().trim().min(7).max(20).regex(/^[0-9+() -]+$/),
  pickupAddress: z.string().trim().max(500).default('Walk-in'),
  notes: z.string().trim().max(1000).optional(),
  items: z.array(z.object({
    serviceId: z.string().min(1),
    quantity: z.number().int().positive().max(1000),
  })).min(1).max(100),
});

function authorized(req: NextRequest) {
  const secret = process.env.ADMIN_API_SECRET;
  return !!secret && req.headers.get('authorization') === `Bearer ${secret}`;
}
function normalizePhone(value: string) {
  return value.replace(/\\D/g, '').replace(/^0+/, '');
}

export async function POST(req: NextRequest) {
  if (!authorized(req)) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const shopId = process.env.SHOP_ID;
  if (!shopId) return NextResponse.json({ error: 'SHOP_ID is not configured' }, { status: 503 });

  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  const phone = normalizePhone(parsed.data.phone);
  if (phone.length < 7) return NextResponse.json({ error: 'Invalid phone number' }, { status: 400 });

  const serviceIds = [...new Set(parsed.data.items.map(item => item.serviceId))];
  const services = await db.service.findMany({
    where: { shopId, active: true, id: { in: serviceIds } },
  });
  if (services.length !== serviceIds.length) {
    return NextResponse.json({ error: 'One or more services are unavailable' }, { status: 400 });
  }

  const priceByService = new Map(services.map(service => [service.id, service.pricePaise]));
  const subtotalPaise = parsed.data.items.reduce(
    (sum, item) => sum + (priceByService.get(item.serviceId)! * item.quantity), 0,
  );
  if (!Number.isSafeInteger(subtotalPaise) || subtotalPaise < 0) {
    return NextResponse.json({ error: 'Order total is too large' }, { status: 400 });
  }

  try {
    const order = await db.$transaction(async tx => {
      const customer = await tx.customer.upsert({
        where: { shopId_phone: { shopId, phone } },
        update: { name: parsed.data.customerName },
        create: { shopId, phone, name: parsed.data.customerName },
      });
      return tx.order.create({
        data: {
          shopId,
          customerId: customer.id,
          trackingToken: randomBytes(32).toString('hex'),
          pickupAddress: parsed.data.pickupAddress,
          customerNotes: parsed.data.notes,
          subtotalPaise,
          items: { create: parsed.data.items.map(item => ({
            serviceId: item.serviceId,
            quantity: item.quantity,
            unitPricePaise: priceByService.get(item.serviceId)!,
          })) },
        },
        select: { id: true, trackingToken: true, status: true, subtotalPaise: true },
      });
    });

    await writeAudit({
      shopId,
      action: 'WALK_IN_ORDER_CREATED',
      entityType: 'Order',
      entityId: order.id,
      details: { subtotalPaise },
    });
    return NextResponse.json(order, { status: 201 });
  } catch (error) {
    console.error('Walk-in order creation failed', error);
    return NextResponse.json({ error: 'Could not create walk-in order' }, { status: 500 });
  }
}
