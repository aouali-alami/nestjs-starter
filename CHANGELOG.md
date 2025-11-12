# Changelog

All notable changes to this project are documented in this file.
The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/).

## [Unreleased]

## [0.1.0] - 2025-09-12

### Added

- NestJS 10 application with strict TypeScript, ESLint, Prettier, Husky and commitlint
- Typed environment configuration, validated at startup
- PostgreSQL schema, migrations and seed via Prisma
- JWT authentication with single-use rotating refresh tokens and reuse detection
- Role-based access control with global guards and the `@Public`, `@Roles` and `@CurrentUser` decorators
- User profile and admin user-management endpoints with pagination
- Global exception filter with a consistent error response shape
- Structured JSON logging with request IDs
- Helmet, CORS and rate limiting
- Swagger / OpenAPI documentation at `/docs`
- `/health` endpoint for liveness and database checks
- Unit tests and end-to-end tests against a real database
- Multi-stage Dockerfile and Docker Compose setup
- GitHub Actions CI, Dependabot and issue/PR templates
