import request from 'supertest';
import { createTestApp, TestContext } from './utils/test-app';

describe('Health (e2e)', () => {
  let context: TestContext;

  beforeAll(async () => {
    context = await createTestApp();
  });

  afterAll(() => context.app.close());

  it('GET /health reports the database as up', async () => {
    const response = await request(context.app.getHttpServer()).get('/health').expect(200);

    expect(response.body).toMatchObject({ status: 'ok', info: { database: { status: 'up' } } });
  });
});
