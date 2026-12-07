import { NextRequest, NextResponse } from 'next/server';
import { randomBytes } from 'node:crypto';
import { z } from 'zod';
import { db } from '@/lib/db';
import { rateLimit } from '@/lib/rate-limit';

const dateOnly = z.string().regex(/^\\d{4}-\\d{2}-\\d{2}$/).refine(value => {
  const date = new Date(`${value}T00:00:00.000Z`);
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
}, 'Pickup date must be a valid calendar date');

const schema = z.object({
  name: z.string().trim().min(2).max(100),
  phone: z.string().trim().min(8).max(20).regex(/^[0-9+() -]+$/),
  address: z.string().trim().min(8).max(500),
  pickupDate: dateOnly.optional(),
  notes: z.string().trim().max(500).optional(),
});

function normalizePhone(phone: string) {
  return phone.replace(/\\D/g, '').replace(/^0+/, '');
}

export async function POST(req: NextRequest) {
  const limited = rateLimit(req, 'guest-booking', 5);
  if (limited) return limited;

  let raw: unknown;
  try {
    raw = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
  }

  const parsed = schema.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Please check the name, phone, address and pickup date fields.' }, { status: 400 });
  }

  const shopId = process.env.SHOP_ID;
  if (!process.env.DATABASE_URL || !shopId) {
    return NextResponse.json({ error: 'Booking service is not configured. Please contact the shop directly.' }, { status: 503 });
  }

  const input = parsed.data;
  const phone = normalizePhone(input.phone);
  if (phone.length < 8) return NextResponse.json({ error: 'Enter a valid phone number.' }, { status: 400 });

  try {
    const customer = await db.customer.upsert({
      where: { shopId_phone: { shopId, phone } },
      create: { shopId, name: input.name, phone },
      update: { name: input.name },
    });

    const trackingToken = randomBytes(32).toString('base64url');
    const order = await db.order.create({
      data: {
        shopId,
        customerId: customer.id,
        trackingToken,
        pickupAddress: input.address,
        customerNotes: input.notes || null,
        pickupAt: input.pickupDate ? new Date(`${input.pickupDate}T10:00:00+05:30`) : null,
      },
    });

    return NextResponse.json({ orderId: order.id, trackingToken }, { status: 201 });
  } catch (error) {
    console.error('Booking creation failed', error);
    return NextResponse.json({ error: 'We could not save your booking. Please try again or call the shop.' }, { status: 500 });
  }
}
