import { PrismaClient, Role } from '@prisma/client';
import * as bcrypt from 'bcrypt';

const prisma = new PrismaClient();

async function main() {
   const adminPassword = process.env.ADMIN_PASSWORD;
  if (!adminPassword || adminPassword.length < 12) {
    throw new Error('Set ADMIN_PASSWORD (at least 12 characters) before seeding');
  }
  const password = await bcrypt.hash(adminPassword, 10);
  await prisma.user.upsert({
    where: { email: 'admin@agrilink.co.ke' },
    update: {},
    create: {
      email: 'admin@agrilink.co.ke',
      fullName: 'Agri-Connect Admin',
      password,
      role: Role.ADMIN,
      isVerified: true,
    },
  });
  console.log('Admin seeded');
}

main()
  .catch((e) => { console.error(e); process.exit(1); })
  .finally(() => prisma.$disconnect());
