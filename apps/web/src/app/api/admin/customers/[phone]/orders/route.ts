import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
export async function GET(req:NextRequest,{params}:{params:Promise<{phone:string}>}){
 const secret=process.env.ADMIN_API_SECRET;
 if(!secret||req.headers.get('authorization')!==`Bearer ${secret}`)return NextResponse.json({error:'Unauthorized'},{status:401});
 const shopId=process.env.SHOP_ID;if(!shopId)return NextResponse.json({error:'SHOP_ID is not configured'},{status:503});
 const {phone:raw}=await params;const phone=decodeURIComponent(raw).replace(/[^\d+]/g,'').replace(/^\+/,'');
 if(phone.length<7)return NextResponse.json({error:'Invalid phone'},{status:400});
 const customer=await db.customer.findUnique({where:{shopId_phone:{shopId,phone}},include:{orders:{orderBy:{createdAt:'desc'},take:100,include:{items:{include:{service:true}},payments:true}}}});
 if(!customer)return NextResponse.json({customer:null,orders:[]});
 return NextResponse.json({customer:{id:customer.id,name:customer.name,phone:customer.phone},orders:customer.orders});
}
