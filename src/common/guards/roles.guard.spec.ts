import { ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Role } from '@prisma/client';
import { AuthUser } from '../interfaces';
import { RolesGuard } from './roles.guard';

function createContext(user?: AuthUser): ExecutionContext {
  return {
    getHandler: () => undefined,
    getClass: () => undefined,
    switchToHttp: () => ({ getRequest: () => ({ user }) }),
  } as unknown as ExecutionContext;
}

describe('RolesGuard', () => {
  const reflector = new Reflector();
  const guard = new RolesGuard(reflector);
  const admin: AuthUser = { id: '1', email: 'admin@example.com', role: Role.ADMIN };
  const user: AuthUser = { id: '2', email: 'user@example.com', role: Role.USER };

  afterEach(() => jest.restoreAllMocks());

  it('allows access when no roles are required', () => {
    jest.spyOn(reflector, 'getAllAndOverride').mockReturnValue(undefined);

    expect(guard.canActivate(createContext(user))).toBe(true);
  });

  it('allows a user with a required role', () => {
    jest.spyOn(reflector, 'getAllAndOverride').mockReturnValue([Role.ADMIN]);

    expect(guard.canActivate(createContext(admin))).toBe(true);
  });

  it('denies a user without a required role', () => {
    jest.spyOn(reflector, 'getAllAndOverride').mockReturnValue([Role.ADMIN]);

    expect(guard.canActivate(createContext(user))).toBe(false);
  });

  it('denies an unauthenticated request', () => {
    jest.spyOn(reflector, 'getAllAndOverride').mockReturnValue([Role.USER]);

    expect(guard.canActivate(createContext())).toBe(false);
  });
});
