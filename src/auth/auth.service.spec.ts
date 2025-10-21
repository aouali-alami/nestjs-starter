import { UnauthorizedException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { Role, User } from '@prisma/client';
import { hashPassword } from '../common/utils';
import { UserEntity } from '../users/entities/user.entity';
import { UsersService } from '../users/users.service';
import { AuthService } from './auth.service';
import { AuthTokensDto } from './dto';
import { TokenService } from './token.service';

describe('AuthService', () => {
  let service: AuthService;
  let user: User;

  const tokens: AuthTokensDto = {
    accessToken: 'access',
    refreshToken: 'refresh',
    tokenType: 'Bearer',
    expiresIn: '15m',
  };
  const usersService = { create: jest.fn(), findByEmail: jest.fn() };
  const tokenService = { issue: jest.fn(), rotate: jest.fn(), revoke: jest.fn() };

  beforeAll(async () => {
    user = {
      id: 'b3c1f7a2-2f4e-4c1a-9f1e-0c8d7e6f5a4b',
      email: 'jane@example.com',
      name: 'Jane',
      role: Role.USER,
      passwordHash: await hashPassword('S3cure-passw0rd'),
      createdAt: new Date(),
      updatedAt: new Date(),
    };
  });

  beforeEach(async () => {
    jest.clearAllMocks();
    tokenService.issue.mockResolvedValue(tokens);

    const moduleRef = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: UsersService, useValue: usersService },
        { provide: TokenService, useValue: tokenService },
      ],
    }).compile();

    service = moduleRef.get(AuthService);
  });

  describe('register', () => {
    it('creates the user and starts a session', async () => {
      usersService.create.mockResolvedValue(new UserEntity(user));

      const result = await service.register({ email: user.email, password: 'S3cure-passw0rd' });

      expect(result).toMatchObject({ ...tokens, user: { id: user.id } });
      expect(tokenService.issue).toHaveBeenCalledWith(expect.objectContaining({ id: user.id }));
    });
  });

  describe('login', () => {
    it('returns tokens for valid credentials', async () => {
      usersService.findByEmail.mockResolvedValue(user);

      const result = await service.login({ email: user.email, password: 'S3cure-passw0rd' });

      expect(result.accessToken).toBe('access');
      expect(result.user).toBeInstanceOf(UserEntity);
    });

    it('rejects a wrong password', async () => {
      usersService.findByEmail.mockResolvedValue(user);

      await expect(
        service.login({ email: user.email, password: 'wrong-password' }),
      ).rejects.toBeInstanceOf(UnauthorizedException);
      expect(tokenService.issue).not.toHaveBeenCalled();
    });

    it('rejects an unknown email with the same error', async () => {
      usersService.findByEmail.mockResolvedValue(null);

      await expect(
        service.login({ email: 'nobody@example.com', password: 'S3cure-passw0rd' }),
      ).rejects.toThrow('Invalid email or password');
    });
  });

  describe('refresh', () => {
    it('delegates rotation to the token service', async () => {
      tokenService.rotate.mockResolvedValue(tokens);

      await service.refresh({ userId: user.id, tokenId: 'jti', refreshToken: 'refresh' });

      expect(tokenService.rotate).toHaveBeenCalledWith(user.id, 'jti', 'refresh');
    });
  });
});
