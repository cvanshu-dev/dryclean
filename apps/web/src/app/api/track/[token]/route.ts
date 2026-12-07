import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { rateLimit } from '@/lib/rate-limit';

export async function GET(req: NextRequest, { params }: { params: Promise<{ token: string }> }) {
  const limited = rateLimit(req, 'order-tracking', 30);
  if (limited) return limited;
  const { token } = await params;
  if (!token || token.length < 30) return NextResponse.json({ error: 'Invalid tracking link' }, { status: 404 });
  const order = await db.order.findUnique({
    where: { trackingToken: token },
    select: {
      status: true, createdAt: true, pickupAt: true, deliveryAt: true,
      customer: { select: { name: true } },
      items: { select: { quantity: true, service: { select: { name: true } } } },
      subtotalPaise: true, paidPaise: true,
    },
  });
  if (!order) return NextResponse.json({ error: 'Order not found' }, { status: 404 });
  return NextResponse.json(order, { headers: { 'Cache-Control': 'no-store' } });
}
