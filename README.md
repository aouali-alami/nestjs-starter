# NestJS Production Starter

> A production-ready NestJS API boilerplate with authentication, role-based access, Swagger docs, Docker, tests and CI — so new projects start from a solid base instead of from scratch.

![CI](https://github.com/alamiouali/nestjs-starter/actions/workflows/ci.yml/badge.svg)
![Node](https://img.shields.io/badge/node-20%2B-339933?logo=node.js&logoColor=white)
![NestJS](https://img.shields.io/badge/NestJS-10-E0234E?logo=nestjs&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178C6?logo=typescript&logoColor=white)
![License](https://img.shields.io/badge/license-MIT-blue)

---

## Why this exists

Every backend project needs the same foundation: auth, validation, config, logging, database migrations, API docs, containers and a CI pipeline. Setting that up well takes days. This starter bundles those decisions into one clean, tested codebase you can clone and build on.

## Features

- **Authentication** — JWT access tokens + single-use rotating refresh tokens with reuse detection, password hashing with bcrypt
- **Authorization** — global guards, role-based access (`@Roles(Role.ADMIN)`), `@Public()` and `@CurrentUser()` decorators
- **Validation** — global `ValidationPipe` with `class-validator` DTOs, whitelisting and transformation
- **Database** — PostgreSQL with Prisma ORM, migrations and seed script
- **API docs** — auto-generated Swagger / OpenAPI at `/docs`, including auth
- **Config** — typed, validated environment variables (fails fast on missing values)
- **Error handling** — global exception filter with a consistent error response shape
- **Security** — Helmet, CORS config, rate limiting via `@nestjs/throttler` (stricter on credential endpoints)
- **Health checks** — `/health` endpoint for DB and app liveness (`@nestjs/terminus`)
- **Logging** — structured JSON logs with request IDs
- **Testing** — unit tests (Jest) and e2e tests (Supertest) against a real test database
- **Docker** — multi-stage Dockerfile + `docker compose` for app and Postgres
- **CI** — GitHub Actions: lint, type-check, test, build on every push and PR

## Tech stack

| Area         | Tools                                  |
| ------------ | -------------------------------------- |
| Framework    | NestJS 10, TypeScript (strict)         |
| Database     | PostgreSQL 16, Prisma                  |
| Auth         | Passport, JWT, bcrypt                  |
| Docs         | Swagger / OpenAPI                      |
| Testing      | Jest, Supertest                        |
| DevOps       | Docker, Docker Compose, GitHub Actions |
| Code quality | ESLint, Prettier, Husky, lint-staged   |

## Architecture

```mermaid
flowchart LR
    Client -->|HTTP| Guards[Guards<br/>JWT · Roles · Throttle]
    Guards --> Pipes[ValidationPipe]
    Pipes --> Controllers
    Controllers --> Services
    Services --> Prisma[(PostgreSQL<br/>via Prisma)]
    Controllers -. errors .-> Filter[Global Exception Filter]
```

## Project structure

```
src/
├── auth/              # register, login, refresh, logout
│   ├── dto/
│   ├── guards/        # global JWT guard, refresh-token guard
│   ├── strategies/    # Passport access & refresh strategies
│   └── token.service.ts  # token issuing, rotation & revocation
├── users/             # profile + admin user management
│   ├── dto/
│   └── entities/      # UserEntity (password hash never serialized)
├── common/
│   ├── decorators/    # @Roles, @CurrentUser, @Public
│   ├── dto/           # pagination
│   ├── filters/       # global exception filter
│   ├── guards/        # RolesGuard
│   ├── logger/        # pino logger with request IDs
│   └── utils/         # password hashing
├── config/            # typed env config + validation schema
├── health/            # health check endpoint
├── prisma/            # Prisma service & module
├── app.setup.ts       # global HTTP pipeline (shared with e2e tests)
├── swagger.ts
└── main.ts
prisma/
├── schema.prisma
├── migrations/
└── seed.ts
test/                  # e2e tests + helpers
```

### Authentication flow

1. `POST /auth/login` returns a short-lived **access token** and a long-lived **refresh token**.
2. Send the access token as `Authorization: Bearer <token>`. Every route requires it unless marked `@Public()`.
3. When it expires, call `POST /auth/refresh` with the refresh token to get a **new pair**. The old refresh token is revoked.
4. Refresh tokens are stored only as SHA-256 hashes. If an already-used token is presented again, it is treated as stolen and **all sessions of that user are revoked**.

```ts
@Roles(Role.ADMIN)
@Get()
findAll(@Query() query: PaginationQueryDto) { ... }

@Get('me')
me(@CurrentUser('id') userId: string) { ... }
```

### Error format

Every error uses the same shape, including a `requestId` that also appears in the logs and the `x-request-id` response header:

```json
{
  "statusCode": 404,
  "error": "Not Found",
  "message": "User not found",
  "path": "/users/0b7c...",
  "timestamp": "2025-09-12T12:00:00.000Z",
  "requestId": "5e01d594-41ed-450e-ace7-5bebc15ab131"
}
```

## Getting started

### Prerequisites

- Node.js 20+
- Docker & Docker Compose

### Run with Docker (recommended)

```bash
git clone https://github.com/alamiouali/nestjs-starter.git
cd nestjs-starter
cp .env.example .env
docker compose up --build
```

API: `http://localhost:3000` · Swagger: `http://localhost:3000/docs`

### Run locally

```bash
npm install
cp .env.example .env
docker compose up -d db        # only the database
npx prisma migrate dev
npm run seed
npm run start:dev
```

The seed creates `admin@example.com` / `Admin123!` (ADMIN) and `demo@example.com` / `Demo123!` (USER). Change the admin credentials with `SEED_ADMIN_EMAIL` and `SEED_ADMIN_PASSWORD`.

## Environment variables

| Variable                 | Description                              | Default / example                              |
| ------------------------ | ---------------------------------------- | ---------------------------------------------- |
| `NODE_ENV`               | `development`, `production` or `test`    | `development`                                  |
| `PORT`                   | API port                                 | `3000`                                         |
| `LOG_LEVEL`              | `fatal` … `trace`, or `silent`           | `info`                                         |
| `DATABASE_URL`           | Postgres connection string               | `postgresql://app:app@localhost:5432/app`      |
| `JWT_ACCESS_SECRET`      | Secret for access tokens (**required**)  | `change-me`                                    |
| `JWT_ACCESS_EXPIRES_IN`  | Access token lifetime                    | `15m`                                          |
| `JWT_REFRESH_SECRET`     | Secret for refresh tokens (**required**) | `change-me-too`                                |
| `JWT_REFRESH_EXPIRES_IN` | Refresh token lifetime                   | `7d`                                           |
| `CORS_ORIGIN`            | Comma-separated allowed origins          | `http://localhost:5173`                        |
| `THROTTLE_TTL`           | Rate-limit window in ms                  | `60000`                                        |
| `THROTTLE_LIMIT`         | Requests allowed per window              | `100`                                          |
| `TEST_DATABASE_URL`      | Database used by e2e tests               | `postgresql://app:app@localhost:5432/app_test` |

The app validates these on startup and refuses to boot if a required value is missing or invalid.

## API overview

| Method | Endpoint          | Auth    | Description                      |
| ------ | ----------------- | ------- | -------------------------------- |
| POST   | `/auth/register`  | Public  | Create an account and get tokens |
| POST   | `/auth/login`     | Public  | Get access + refresh token       |
| POST   | `/auth/refresh`   | Refresh | Rotate tokens                    |
| POST   | `/auth/logout`    | JWT     | Invalidate refresh token         |
| GET    | `/users/me`       | JWT     | Current user profile             |
| PATCH  | `/users/me`       | JWT     | Update name and/or password      |
| GET    | `/users`          | Admin   | List users (paginated)           |
| GET    | `/users/:id`      | Admin   | Get a user                       |
| PATCH  | `/users/:id/role` | Admin   | Change a user's role             |
| DELETE | `/users/:id`      | Admin   | Delete a user                    |
| GET    | `/health`         | Public  | Liveness & DB check              |

Full, interactive documentation is available in Swagger at `/docs`.

## Testing

```bash
npm run test         # unit tests
npm run test:e2e     # e2e tests (uses a separate test database)
npm run test:cov     # coverage report
```

E2E tests run against a real PostgreSQL database, `app_test`, which `docker compose` creates automatically. Point them elsewhere with `TEST_DATABASE_URL`. Migrations are applied before the suite runs, and tables are truncated between tests.

## Scripts

| Command                  | What it does                        |
| ------------------------ | ----------------------------------- |
| `npm run start:dev`      | Start in watch mode                 |
| `npm run build`          | Compile to `dist/`                  |
| `npm run start:prod`     | Run the compiled app                |
| `npm run lint`           | ESLint + Prettier check             |
| `npm run typecheck`      | TypeScript type-check               |
| `npm run prisma:migrate` | Create/apply a migration (dev)      |
| `npm run prisma:deploy`  | Apply pending migrations (prod/CI)  |
| `npm run prisma:studio`  | Open Prisma Studio                  |
| `npm run seed`           | Seed an admin and demo user         |
| `npm run db:reset`       | Drop, re-migrate and re-seed the DB |

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md) for the branching model and commit conventions.

## Roadmap

- [ ] Email verification & password reset
- [ ] OAuth login (Google, GitHub)
- [ ] Redis caching module
- [ ] OpenTelemetry tracing

## License

MIT — free to use as a base for your own projects.

---

Built by [Alami](https://ouali-alami.tech) · [LinkedIn](https://www.linkedin.com/in/abdessamad-ouali-alami-5b30a9382)
