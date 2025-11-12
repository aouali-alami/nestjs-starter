import request from 'supertest';
import {
  createSession,
  createTestApp,
  DEFAULT_PASSWORD,
  resetDatabase,
  TestContext,
} from './utils/test-app';

describe('Auth (e2e)', () => {
  let context: TestContext;
  const http = () => request(context.app.getHttpServer());

  beforeAll(async () => {
    context = await createTestApp();
  });

  beforeEach(() => resetDatabase(context.prisma));

  afterAll(() => context.app.close());

  describe('POST /auth/register', () => {
    it('creates an account and returns a session', async () => {
      const response = await http()
        .post('/auth/register')
        .send({ email: 'New.User@Example.com', password: DEFAULT_PASSWORD, name: 'New User' })
        .expect(201);

      expect(response.body).toMatchObject({
        user: { email: 'new.user@example.com', name: 'New User', role: 'USER' },
        tokenType: 'Bearer',
        accessToken: expect.any(String),
        refreshToken: expect.any(String),
      });
      expect(response.body.user).not.toHaveProperty('passwordHash');
    });

    it('rejects a duplicate email', async () => {
      await createSession(context, 'taken@example.com');

      const response = await http()
        .post('/auth/register')
        .send({ email: 'taken@example.com', password: DEFAULT_PASSWORD })
        .expect(409);

      expect(response.body.message).toBe('Email is already registered');
    });

    it('validates the payload', async () => {
      const response = await http()
        .post('/auth/register')
        .send({ email: 'not-an-email', password: 'short', isAdmin: true })
        .expect(400);

      expect(response.body).toMatchObject({ statusCode: 400, error: 'Bad Request' });
      expect(response.body.message).toEqual(
        expect.arrayContaining([
          'property isAdmin should not exist',
          'email must be an email',
          expect.stringContaining('password must be longer'),
        ]),
      );
    });
  });

  describe('POST /auth/login', () => {
    it('rejects invalid credentials', async () => {
      await createSession(context, 'jane@example.com');

      await http()
        .post('/auth/login')
        .send({ email: 'jane@example.com', password: 'wrong-password' })
        .expect(401);
    });
  });

  describe('POST /auth/refresh', () => {
    it('rotates the refresh token', async () => {
      const session = await createSession(context, 'jane@example.com');

      const response = await http()
        .post('/auth/refresh')
        .send({ refreshToken: session.refreshToken })
        .expect(200);

      expect(response.body.refreshToken).not.toBe(session.refreshToken);
      await http().get('/users/me').auth(response.body.accessToken, { type: 'bearer' }).expect(200);
    });

    it('revokes all sessions when a refresh token is reused', async () => {
      const session = await createSession(context, 'jane@example.com');
      const rotated = await http()
        .post('/auth/refresh')
        .send({ refreshToken: session.refreshToken })
        .expect(200);

      await http().post('/auth/refresh').send({ refreshToken: session.refreshToken }).expect(401);

      // The token issued by the legitimate rotation is now revoked as well.
      await http()
        .post('/auth/refresh')
        .send({ refreshToken: rotated.body.refreshToken })
        .expect(401);
    });

    it('rejects an access token used as a refresh token', async () => {
      const session = await createSession(context, 'jane@example.com');

      await http().post('/auth/refresh').send({ refreshToken: session.accessToken }).expect(401);
    });
  });

  describe('POST /auth/logout', () => {
    it('revokes the refresh token', async () => {
      const session = await createSession(context, 'jane@example.com');

      await http()
        .post('/auth/logout')
        .auth(session.accessToken, { type: 'bearer' })
        .send({ refreshToken: session.refreshToken })
        .expect(204);

      await http().post('/auth/refresh').send({ refreshToken: session.refreshToken }).expect(401);
    });

    it('requires an access token', async () => {
      const session = await createSession(context, 'jane@example.com');

      await http().post('/auth/logout').send({ refreshToken: session.refreshToken }).expect(401);
    });
  });
});
