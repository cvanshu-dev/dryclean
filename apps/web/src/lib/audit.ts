import {db} from '@/lib/db';
export async function writeAudit(input:{shopId:string;actor?:string|null;action:string;entityType:string;entityId?:string|null;details?:unknown}){await db.auditLog.create({data:{shopId:input.shopId,actor:input.actor||'shared-admin-token',action:input.action,entityType:input.entityType,entityId:input.entityId||null,details:input.details as any}});}
