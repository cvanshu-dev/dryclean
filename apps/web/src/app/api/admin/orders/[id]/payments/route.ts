import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { db } from '@/lib/db';
import { writeAudit } from '@/lib/audit';

const schema = z.object({
  amountPaise: z.number().int().positive().max(Number.MAX_SAFE_INTEGER),
  method: z.enum(['CASH', 'UPI']),
  reference: z.string().trim().max(120).optional(),
  status: z.enum(['PENDING', 'VERIFIED', 'REJECTED']).default('PENDING'),
});

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const secret = process.env.ADMIN_API_SECRET;
  if (!secret || req.headers.get('authorization') !== `Bearer ${secret}`)
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  const { id } = await params;
  const shopId = process.env.SHOP_ID;
  if (!shopId) return NextResponse.json({ error: 'SHOP_ID is not configured' }, { status: 503 });

  try {
    const payment = await db.$transaction(async tx => {
      const order = await tx.order.findFirst({ where: { id, shopId }, select: { id: true, subtotalPaise: true, paidPaise: true } });
      if (!order) throw new Error('ORDER_NOT_FOUND');
      if (parsed.data.status === 'VERIFIED' && order.paidPaise + parsed.data.amountPaise > order.subtotalPaise)
        throw new Error('PAYMENT_EXCEEDS_BALANCE');
      const created = await tx.payment.create({ data: { orderId: id, ...parsed.data } });
      if (created.status === 'VERIFIED') {
        await tx.order.update({ where: { id }, data: { paidPaise: { increment: created.amountPaise } } });
      }
      return created;
    }, { isolationLevel: 'Serializable' });
    await writeAudit({ shopId, action: 'PAYMENT_RECORDED', entityType: 'Payment', entityId: payment.id, details: { orderId: id, amountPaise: payment.amountPaise, method: payment.method, status: payment.status } });
    return NextResponse.json({ paymentId: payment.id, status: payment.status }, { status: 201 });
  } catch (error) {
    if (error instanceof Error && error.message === 'ORDER_NOT_FOUND')
      return NextResponse.json({ error: 'Order not found' }, { status: 404 });
    if (error instanceof Error && error.message === 'PAYMENT_EXCEEDS_BALANCE')
      return NextResponse.json({ error: 'Verified payment exceeds outstanding balance' }, { status: 409 });
    console.error('Payment recording failed', error);
    return NextResponse.json({ error: 'Could not record payment' }, { status: 500 });
  }
}
