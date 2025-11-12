# Contributing

Thanks for taking the time to contribute! This guide covers the workflow used in this repository.

## Development setup

```bash
npm install                  # also installs the Git hooks
cp .env.example .env
docker compose up -d db
npm run prisma:migrate
npm run seed
npm run start:dev
```

## Branching model

`main` is always releasable. All work happens on short-lived branches and is merged through a pull request.

| Prefix                    | Use for                                | Example                    |
| ------------------------- | -------------------------------------- | -------------------------- |
| `feat/`                   | New features                           | `feat/password-reset`      |
| `fix/`                    | Bug fixes                              | `fix/refresh-token-expiry` |
| `refactor/`               | Code changes without behaviour changes | `refactor/token-service`   |
| `test/`                   | Tests only                             | `test/users-e2e`           |
| `docs/`                   | Documentation                          | `docs/deployment-guide`    |
| `chore/`, `ci/`, `build/` | Tooling, CI, build and dependencies    | `ci/cache-prisma`          |

## Commit messages

Commits follow [Conventional Commits](https://www.conventionalcommits.org/), enforced by commitlint:

```
<type>(<optional scope>): <short summary>

feat(auth): add password reset endpoint
fix(users): return 404 for unknown ids
```

Common types: `feat`, `fix`, `refactor`, `test`, `docs`, `build`, `ci`, `chore`.

## Before opening a pull request

- `npm run lint`, `npm run typecheck`, `npm test` and `npm run test:e2e` pass
- New behaviour is covered by unit and/or e2e tests
- Schema changes come with a Prisma migration (`npm run prisma:migrate -- --name <change>`)
- README and Swagger annotations reflect API changes

The pre-commit hook runs ESLint and Prettier on staged files, and CI runs the full pipeline on every pull request.
