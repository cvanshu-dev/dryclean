import { NextRequest, NextResponse } from 'next/server';
import { randomBytes } from 'node:crypto';
import { z } from 'zod';
const bookingSchema=z.object({name:z.string().trim().min(2).max(100),phone:z.string().trim().min(8).max(20).regex(/^[0-9+() -]+$/),address:z.string().trim().min(8).max(500),pickupDate:z.string().optional(),notes:z.string().max(500).optional()});
export async function POST(req:NextRequest){let raw:unknown;try{raw=await req.json()}catch{return NextResponse.json({error:'Invalid JSON body'}, {status:400})}const parsed=bookingSchema.safeParse(raw);if(!parsed.success)return NextResponse.json({error:'Please check the name, phone and address fields.'},{status:400});const trackingToken=randomBytes(24).toString('base64url');
// Persistence is intentionally gated until DATABASE_URL and a shop are configured.
if(!process.env.DATABASE_URL)return NextResponse.json({error:'Booking service is not configured yet. Please call the shop to arrange pickup.'},{status:503});
return NextResponse.json({error:'Database booking persistence is not wired yet.'},{status:503});}
