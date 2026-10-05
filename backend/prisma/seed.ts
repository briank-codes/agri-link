import { PrismaClient, Role } from '@prisma/client';
import * as bcrypt from 'bcrypt';

const prisma = new PrismaClient();

async function main() {
  const password = await bcrypt.hash(process.env.ADMIN_PASSWORD ?? 'ChangeMe123!', 10);
  await prisma.user.upsert({
    where: { email: 'admin@agrilink.co.ke' },
    update: {},
    create: {
      email: 'admin@agrilink.co.ke',
      fullName: 'AgriLink Admin',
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
