import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { db } from '@/lib/db';
import { writeAudit } from '@/lib/audit';

const schema = z.object({
  status: z.enum(['BOOKING_RECEIVED', 'CONFIRMED', 'PICKUP_SCHEDULED', 'RECEIVED_AT_SHOP', 'PROCESSING', 'READY', 'OUT_FOR_DELIVERY', 'DELIVERED', 'CANCELLED']),
});

const transitions: Record<string, readonly string[]> = {
  BOOKING_RECEIVED: ['CONFIRMED', 'PICKUP_SCHEDULED', 'CANCELLED'],
  CONFIRMED: ['PICKUP_SCHEDULED', 'RECEIVED_AT_SHOP', 'CANCELLED'],
  PICKUP_SCHEDULED: ['RECEIVED_AT_SHOP', 'CANCELLED'],
  RECEIVED_AT_SHOP: ['PROCESSING', 'CANCELLED'],
  PROCESSING: ['READY', 'CANCELLED'],
  READY: ['OUT_FOR_DELIVERY', 'DELIVERED', 'CANCELLED'],
  OUT_FOR_DELIVERY: ['DELIVERED'],
  DELIVERED: [],
  CANCELLED: [],
};

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const secret = process.env.ADMIN_API_SECRET;
  if (!secret || req.headers.get('authorization') !== `Bearer ${secret}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: 'Invalid status' }, { status: 400 });

  const { id } = await params;
  const shopId = process.env.SHOP_ID;
  if (!shopId) return NextResponse.json({ error: 'SHOP_ID is not configured' }, { status: 503 });

  try {
    const result = await db.$transaction(async tx => {
      const order = await tx.order.findFirst({ where: { id, shopId }, select: { status: true } });
      if (!order) return { kind: 'missing' as const };
      if (order.status === parsed.data.status) return { kind: 'unchanged' as const };
      if (!transitions[order.status]?.includes(parsed.data.status)) {
        return { kind: 'invalid-transition' as const, current: order.status };
      }
      await tx.order.update({ where: { id }, data: { status: parsed.data.status } });
      return { kind: 'updated' as const, previous: order.status };
    }, { isolationLevel: 'Serializable' });

    if (result.kind === 'missing') return NextResponse.json({ error: 'Order not found' }, { status: 404 });
    if (result.kind === 'invalid-transition') {
      return NextResponse.json({ error: 'Invalid order status transition', currentStatus: result.current, requestedStatus: parsed.data.status }, { status: 409 });
    }
    if (result.kind === 'updated') {
      await writeAudit({ shopId, action: 'ORDER_STATUS_CHANGED', entityType: 'Order', entityId: id, details: { from: result.previous, to: parsed.data.status } });
    }
    return NextResponse.json({ ok: true, status: parsed.data.status });
  } catch (error) {
    console.error('Order status update failed', error);
    return NextResponse.json({ error: 'Could not update order status' }, { status: 500 });
  }
}
