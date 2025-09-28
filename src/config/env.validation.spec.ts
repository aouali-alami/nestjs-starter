import { Environment, validateEnv } from './env.validation';

describe('validateEnv', () => {
  const validEnv = {
    DATABASE_URL: 'postgresql://app:app@localhost:5432/app',
    JWT_ACCESS_SECRET: 'access-secret',
    JWT_REFRESH_SECRET: 'refresh-secret',
  };

  it('applies defaults for optional values', () => {
    const env = validateEnv(validEnv);

    expect(env.NODE_ENV).toBe(Environment.Development);
    expect(env.PORT).toBe(3000);
    expect(env.JWT_ACCESS_EXPIRES_IN).toBe('15m');
  });

  it('coerces numeric strings', () => {
    const env = validateEnv({ ...validEnv, PORT: '8080', THROTTLE_LIMIT: '5' });

    expect(env.PORT).toBe(8080);
    expect(env.THROTTLE_LIMIT).toBe(5);
  });

  it('fails fast when a required variable is missing', () => {
    const { JWT_ACCESS_SECRET: _omitted, ...incomplete } = validEnv;

    expect(() => validateEnv(incomplete)).toThrow(/JWT_ACCESS_SECRET/);
  });

  it('rejects an unknown NODE_ENV', () => {
    expect(() => validateEnv({ ...validEnv, NODE_ENV: 'staging' })).toThrow(/NODE_ENV/);
  });
});
