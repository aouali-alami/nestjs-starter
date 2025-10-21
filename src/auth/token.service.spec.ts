import { UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Test } from '@nestjs/testing';
import { Role } from '@prisma/client';
import { createHash } from 'node:crypto';
import { jwtConfig } from '../config';
import { PrismaService } from '../prisma';
import { TokenService } from './token.service';

const sha256 = (value: string) => createHash('sha256').update(value).digest('hex');

describe('TokenService', () => {
  let service: TokenService;
  let jwt: JwtService;

  const user = { id: 'user-1', email: 'jane@example.com', role: Role.USER };
  const config = {
    accessSecret: 'access-secret',
    accessExpiresIn: '15m',
    refreshSecret: 'refresh-secret',
    refreshExpiresIn: '7d',
  };
  const prisma = {
    refreshToken: {
      create: jest.fn(),
      findUnique: jest.fn(),
      updateMany: jest.fn(),
    },
  };

  beforeEach(async () => {
    jest.clearAllMocks();

    const moduleRef = await Test.createTestingModule({
      providers: [
        TokenService,
        JwtService,
        { provide: PrismaService, useValue: prisma },
        { provide: jwtConfig.KEY, useValue: config },
      ],
    }).compile();

    service = moduleRef.get(TokenService);
    jwt = moduleRef.get(JwtService);
  });

  describe('issue', () => {
    it('signs both tokens and persists only a hash of the refresh token', async () => {
      const result = await service.issue(user);

      const access = jwt.verify<{ sub: string; role: Role }>(result.accessToken, {
        secret: config.accessSecret,
      });
      const refresh = jwt.verify<{ sub: string; jti: string }>(result.refreshToken, {
        secret: config.refreshSecret,
      });
      const { data } = prisma.refreshToken.create.mock.calls[0][0];

      expect(access).toMatchObject({ sub: user.id, role: Role.USER });
      expect(data).toMatchObject({
        id: refresh.jti,
        userId: user.id,
        tokenHash: sha256(result.refreshToken),
      });
      expect(data.tokenHash).not.toBe(result.refreshToken);
    });
  });

  describe('rotate', () => {
    const storedToken = (token: string, overrides = {}) => ({
      id: 'jti-1',
      userId: user.id,
      tokenHash: sha256(token),
      expiresAt: new Date(Date.now() + 60_000),
      revokedAt: null,
      user,
      ...overrides,
    });

    it('revokes the presented token and issues a new pair', async () => {
      prisma.refreshToken.findUnique.mockResolvedValue(storedToken('refresh'));
      prisma.refreshToken.updateMany.mockResolvedValue({ count: 1 });

      const result = await service.rotate(user.id, 'jti-1', 'refresh');

      expect(prisma.refreshToken.updateMany).toHaveBeenCalledWith({
        where: { id: 'jti-1', revokedAt: null },
        data: { revokedAt: expect.any(Date) },
      });
      expect(result.refreshToken).toEqual(expect.any(String));
    });

    it('rejects a token whose hash does not match', async () => {
      prisma.refreshToken.findUnique.mockResolvedValue(storedToken('other-token'));

      await expect(service.rotate(user.id, 'jti-1', 'refresh')).rejects.toBeInstanceOf(
        UnauthorizedException,
      );
    });

    it('rejects an expired session', async () => {
      prisma.refreshToken.findUnique.mockResolvedValue(
        storedToken('refresh', { expiresAt: new Date(Date.now() - 1) }),
      );

      await expect(service.rotate(user.id, 'jti-1', 'refresh')).rejects.toThrow(/expired/);
    });

    it('revokes every session when a used token is replayed', async () => {
      prisma.refreshToken.findUnique.mockResolvedValue(
        storedToken('refresh', { revokedAt: new Date() }),
      );
      prisma.refreshToken.updateMany.mockResolvedValue({ count: 0 });

      await expect(service.rotate(user.id, 'jti-1', 'refresh')).rejects.toThrow(/reuse/);
      expect(prisma.refreshToken.updateMany).toHaveBeenLastCalledWith({
        where: { userId: user.id, revokedAt: null },
        data: { revokedAt: expect.any(Date) },
      });
    });
  });

  describe('revoke', () => {
    it('ignores tokens that belong to another user', async () => {
      const { refreshToken } = await service.issue({ ...user, id: 'someone-else' });

      await service.revoke(user.id, refreshToken);

      expect(prisma.refreshToken.updateMany).not.toHaveBeenCalled();
    });
  });
});
