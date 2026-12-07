import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';

export async function GET(req: NextRequest) {
  const secret = process.env.ADMIN_API_SECRET;
  if (!secret || req.headers.get('authorization') !== `Bearer ${secret}`)
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const shopId = process.env.SHOP_ID;
  if (!shopId) return NextResponse.json({ error: 'SHOP_ID is not configured' }, { status: 503 });
  const fromParam = req.nextUrl.searchParams.get('from');
  const toParam = req.nextUrl.searchParams.get('to');
  const from = fromParam ? new Date(fromParam) : new Date(new Date().setHours(0, 0, 0, 0));
  const to = toParam ? new Date(toParam) : new Date();
  if (Number.isNaN(from.getTime()) || Number.isNaN(to.getTime()) || from > to)
    return NextResponse.json({ error: 'Invalid date range' }, { status: 400 });

  const orders = await db.order.findMany({
    where: { shopId, createdAt: { gte: from, lte: to } },
    select: { id: true, status: true, subtotalPaise: true, paidPaise: true, createdAt: true },
  });
  const total = orders.reduce((n, o) => n + o.subtotalPaise, 0);
  const paid = orders.reduce((n, o) => n + o.paidPaise, 0);
  const byStatus = orders.reduce<Record<string, number>>((acc, order) => {
    acc[order.status] = (acc[order.status] ?? 0) + 1;
    return acc;
  }, {});
  return NextResponse.json({ from: from.toISOString(), to: to.toISOString(), orderCount: orders.length, totalPaise: total, paidPaise: paid, outstandingPaise: Math.max(0, total - paid), byStatus });
}
