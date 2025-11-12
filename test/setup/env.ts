/**
 * Environment for e2e tests. Always points at a dedicated test database so a
 * local `.env` can never cause tests to wipe development data.
 */
export const TEST_DATABASE_URL =
  process.env.TEST_DATABASE_URL ?? 'postgresql://app:app@localhost:5432/app_test?schema=public';

Object.assign(process.env, {
  NODE_ENV: 'test',
  LOG_LEVEL: 'silent',
  DATABASE_URL: TEST_DATABASE_URL,
  JWT_ACCESS_SECRET: 'e2e-access-secret',
  JWT_ACCESS_EXPIRES_IN: '15m',
  JWT_REFRESH_SECRET: 'e2e-refresh-secret',
  JWT_REFRESH_EXPIRES_IN: '7d',
});
