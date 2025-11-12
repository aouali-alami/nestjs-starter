import { execSync } from 'node:child_process';
import { TEST_DATABASE_URL } from './env';

/** Applies all migrations to the test database once before the suite runs. */
export default function globalSetup(): void {
  execSync('npx prisma migrate deploy', {
    env: { ...process.env, DATABASE_URL: TEST_DATABASE_URL },
    stdio: 'ignore',
  });
}
