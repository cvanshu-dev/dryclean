import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  const shopId = process.env.SHOP_ID;
  const shopName = process.env.SHOP_NAME ?? 'My Laundry Shop';
  if (!shopId) throw new Error('Set SHOP_ID before running the seed.');

  await prisma.shop.upsert({
    where: { id: shopId },
    update: { name: shopName },
    create: { id: shopId, name: shopName },
  });

  const defaults = [
    { name: 'Wash & Fold', unit: 'kg', pricePaise: 8000, description: 'Everyday wash and fold' },
    { name: 'Steam Iron', unit: 'item', pricePaise: 1500, description: 'Steam ironing' },
    { name: 'Dry Clean', unit: 'item', pricePaise: 9000, description: 'Professional dry cleaning' },
  ];
  for (const service of defaults) {
    await prisma.service.upsert({
      where: { shopId_name: { shopId, name: service.name } },
      update: { ...service, active: true },
      create: { shopId, ...service },
    });
  }
}

main().finally(() => prisma.$disconnect());
