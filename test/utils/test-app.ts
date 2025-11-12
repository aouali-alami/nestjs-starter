import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { Role } from '@prisma/client';
import { App } from 'supertest/types';
import request from 'supertest';
import { AppModule } from '../../src/app.module';
import { configureApp } from '../../src/app.setup';
import { hashPassword } from '../../src/common/utils';
import { PrismaService } from '../../src/prisma';

export interface TestContext {
  app: INestApplication<App>;
  prisma: PrismaService;
}

export async function createTestApp(): Promise<TestContext> {
  const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
  const app = moduleRef.createNestApplication<INestApplication<App>>({ logger: false });

  configureApp(app);
  await app.init();

  return { app, prisma: app.get(PrismaService) };
}

export async function resetDatabase(prisma: PrismaService): Promise<void> {
  await prisma.$executeRawUnsafe('TRUNCATE TABLE "refresh_tokens", "users" CASCADE');
}

export interface Session {
  userId: string;
  accessToken: string;
  refreshToken: string;
}

export const DEFAULT_PASSWORD = 'S3cure-passw0rd';

/** Creates a user directly in the database and logs in through the API. */
export async function createSession(
  context: TestContext,
  email: string,
  role: Role = Role.USER,
): Promise<Session> {
  const user = await context.prisma.user.create({
    data: { email, role, passwordHash: await hashPassword(DEFAULT_PASSWORD) },
  });

  const response = await request(context.app.getHttpServer())
    .post('/auth/login')
    .send({ email, password: DEFAULT_PASSWORD })
    .expect(200);

  const { accessToken, refreshToken } = response.body as Omit<Session, 'userId'>;
  return { userId: user.id, accessToken, refreshToken };
}
