import { registerAs } from '@nestjs/config';
import { Environment, LogLevel } from './env.validation';

export const appConfig = registerAs('app', () => ({
  env: (process.env.NODE_ENV ?? Environment.Development) as Environment,
  port: Number(process.env.PORT ?? 3000),
  corsOrigin: process.env.CORS_ORIGIN
    ? process.env.CORS_ORIGIN.split(',').map((origin) => origin.trim())
    : [],
  throttle: {
    ttl: Number(process.env.THROTTLE_TTL ?? 60_000),
    limit: Number(process.env.THROTTLE_LIMIT ?? 100),
  },
  logLevel: (process.env.LOG_LEVEL ?? LogLevel.Info) as LogLevel,
}));
