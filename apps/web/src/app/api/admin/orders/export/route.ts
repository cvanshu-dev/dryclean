import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
export async function GET(req:NextRequest){
 const secret=process.env.ADMIN_API_SECRET;
 if(!secret||req.headers.get('authorization')!==`Bearer ${secret}`)return NextResponse.json({error:'Unauthorized'},{status:401});
 const shopId=process.env.SHOP_ID;if(!shopId)return NextResponse.json({error:'SHOP_ID is not configured'},{status:503});
 const orders=await db.order.findMany({where:{shopId},orderBy:{createdAt:'desc'},take:5000,include:{customer:true}});
 const q=(v:string)=>'"'+v.replace(/"/g,'""')+'"';
 const rows=[['Order ID','Created','Customer','Phone','Status','Total INR','Paid INR','Balance INR'].join(','),
 ...orders.map(o=>[o.id,o.createdAt.toISOString(),o.customer.name,o.customer.phone,o.status,(o.subtotalPaise/100).toFixed(2),(o.paidPaise/100).toFixed(2),(Math.max(0,o.subtotalPaise-o.paidPaise)/100).toFixed(2)].map(v=>q(String(v))).join(','))];
 return new NextResponse(rows.join('\r\n'),{headers:{'Content-Type':'text/csv; charset=utf-8','Content-Disposition':'attachment; filename="orders.csv"','Cache-Control':'no-store'}});
}
