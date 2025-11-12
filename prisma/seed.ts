import { PrismaClient, Role } from '@prisma/client';
import * as bcrypt from 'bcrypt';

const prisma = new PrismaClient();
const SALT_ROUNDS = 12;

interface SeedUser {
  email: string;
  name: string;
  password: string;
  role: Role;
}

const users: SeedUser[] = [
  {
    email: process.env.SEED_ADMIN_EMAIL ?? 'admin@example.com',
    name: 'Admin',
    password: process.env.SEED_ADMIN_PASSWORD ?? 'Admin123!',
    role: Role.ADMIN,
  },
  {
    email: 'demo@example.com',
    name: 'Demo User',
    password: 'Demo123!',
    role: Role.USER,
  },
];

async function main(): Promise<void> {
  for (const user of users) {
    const passwordHash = await bcrypt.hash(user.password, SALT_ROUNDS);

    await prisma.user.upsert({
      where: { email: user.email },
      update: {},
      create: { email: user.email, name: user.name, role: user.role, passwordHash },
    });

    console.log(`Seeded ${user.role.toLowerCase()} ${user.email}`);
  }
}

main()
  .catch((error: unknown) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => void prisma.$disconnect());
