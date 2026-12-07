import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { db } from '@/lib/db';
const schema = z.object({ kind: z.enum(['pickup','delivery']), scheduledAt: z.string().datetime({ offset: true }) });
export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const secret = process.env.ADMIN_API_SECRET;
  if (!secret || req.headers.get('authorization') !== `Bearer ${secret}`) return NextResponse.json({error:'Unauthorized'},{status:401});
  const shopId=process.env.SHOP_ID;
  if(!shopId)return NextResponse.json({error:'SHOP_ID is not configured'},{status:503});
  const parsed=schema.safeParse(await req.json().catch(()=>null));
  if(!parsed.success)return NextResponse.json({error:parsed.error.flatten()},{status:400});
  const {id}=await params;
  const result=await db.order.updateMany({where:{id,shopId},data:parsed.data.kind==='pickup'?{pickupAt:new Date(parsed.data.scheduledAt),status:'PICKUP_SCHEDULED'}:{deliveryAt:new Date(parsed.data.scheduledAt)}});
  if(!result.count)return NextResponse.json({error:'Order not found'},{status:404});
  return NextResponse.json({ok:true,kind:parsed.data.kind,scheduledAt:parsed.data.scheduledAt});
}
