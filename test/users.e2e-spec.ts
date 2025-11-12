import { Role } from '@prisma/client';
import request from 'supertest';
import {
  createSession,
  createTestApp,
  resetDatabase,
  Session,
  TestContext,
} from './utils/test-app';

describe('Users (e2e)', () => {
  let context: TestContext;
  let admin: Session;
  let user: Session;
  const http = () => request(context.app.getHttpServer());

  beforeAll(async () => {
    context = await createTestApp();
  });

  beforeEach(async () => {
    await resetDatabase(context.prisma);
    admin = await createSession(context, 'admin@example.com', Role.ADMIN);
    user = await createSession(context, 'user@example.com');
  });

  afterAll(() => context.app.close());

  describe('GET /users/me', () => {
    it('returns the current user without sensitive fields', async () => {
      const response = await http()
        .get('/users/me')
        .auth(user.accessToken, { type: 'bearer' })
        .expect(200);

      expect(response.body).toMatchObject({
        id: user.userId,
        email: 'user@example.com',
        role: 'USER',
      });
      expect(response.body).not.toHaveProperty('passwordHash');
    });

    it('requires authentication', async () => {
      const response = await http().get('/users/me').expect(401);

      expect(response.body).toMatchObject({
        statusCode: 401,
        path: '/users/me',
        requestId: expect.any(String),
      });
    });
  });

  describe('PATCH /users/me', () => {
    it('updates the profile', async () => {
      const response = await http()
        .patch('/users/me')
        .auth(user.accessToken, { type: 'bearer' })
        .send({ name: 'Renamed' })
        .expect(200);

      expect(response.body.name).toBe('Renamed');
    });

    it('does not allow changing the role', async () => {
      await http()
        .patch('/users/me')
        .auth(user.accessToken, { type: 'bearer' })
        .send({ role: 'ADMIN' })
        .expect(400);
    });
  });

  describe('GET /users', () => {
    it('returns a paginated list for admins', async () => {
      const response = await http()
        .get('/users?page=1&limit=1')
        .auth(admin.accessToken, { type: 'bearer' })
        .expect(200);

      expect(response.body.data).toHaveLength(1);
      expect(response.body.meta).toEqual({ page: 1, limit: 1, total: 2, totalPages: 2 });
    });

    it('is forbidden for regular users', async () => {
      await http().get('/users').auth(user.accessToken, { type: 'bearer' }).expect(403);
    });

    it('validates pagination parameters', async () => {
      await http().get('/users?limit=1000').auth(admin.accessToken, { type: 'bearer' }).expect(400);
    });
  });

  describe('PATCH /users/:id/role', () => {
    it('lets an admin promote a user', async () => {
      const response = await http()
        .patch(`/users/${user.userId}/role`)
        .auth(admin.accessToken, { type: 'bearer' })
        .send({ role: 'ADMIN' })
        .expect(200);

      expect(response.body.role).toBe('ADMIN');
    });

    it('prevents admins from changing their own role', async () => {
      await http()
        .patch(`/users/${admin.userId}/role`)
        .auth(admin.accessToken, { type: 'bearer' })
        .send({ role: 'USER' })
        .expect(403);
    });
  });

  describe('DELETE /users/:id', () => {
    it('deletes a user', async () => {
      await http()
        .delete(`/users/${user.userId}`)
        .auth(admin.accessToken, { type: 'bearer' })
        .expect(204);
      await http()
        .get(`/users/${user.userId}`)
        .auth(admin.accessToken, { type: 'bearer' })
        .expect(404);
    });

    it('rejects a malformed id', async () => {
      await http()
        .delete('/users/not-a-uuid')
        .auth(admin.accessToken, { type: 'bearer' })
        .expect(400);
    });
  });
});
