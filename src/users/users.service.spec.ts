import { ConflictException, NotFoundException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { Role, User } from '@prisma/client';
import { verifyPassword } from '../common/utils';
import { PaginationQueryDto } from '../common/dto';
import { PrismaService } from '../prisma';
import { UserEntity } from './entities/user.entity';
import { UsersService } from './users.service';

const user: User = {
  id: '6f1c2c1e-7c4b-4b8e-9d5f-2b9a4c3d1e0f',
  email: 'jane@example.com',
  name: 'Jane',
  role: Role.USER,
  passwordHash: 'hash',
  createdAt: new Date(),
  updatedAt: new Date(),
};

describe('UsersService', () => {
  let service: UsersService;
  const prisma = {
    user: {
      create: jest.fn(),
      findUnique: jest.fn(),
      findMany: jest.fn(),
      count: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
    },
    $transaction: jest.fn((queries: Promise<unknown>[]) => Promise.all(queries)),
  };

  beforeEach(async () => {
    jest.clearAllMocks();

    const moduleRef = await Test.createTestingModule({
      providers: [UsersService, { provide: PrismaService, useValue: prisma }],
    }).compile();

    service = moduleRef.get(UsersService);
  });

  describe('create', () => {
    it('stores a bcrypt hash instead of the plain password', async () => {
      prisma.user.findUnique.mockResolvedValue(null);
      prisma.user.create.mockImplementation(({ data }: { data: Partial<User> }) =>
        Promise.resolve({ ...user, ...data }),
      );

      const created = await service.create({ email: user.email, password: 'S3cure-passw0rd' });
      const { data } = prisma.user.create.mock.calls[0][0] as { data: User };

      expect(created).toBeInstanceOf(UserEntity);
      expect(data.passwordHash).not.toBe('S3cure-passw0rd');
      await expect(verifyPassword('S3cure-passw0rd', data.passwordHash)).resolves.toBe(true);
    });

    it('rejects an email that is already registered', async () => {
      prisma.user.findUnique.mockResolvedValue(user);

      await expect(
        service.create({ email: user.email, password: 'S3cure-passw0rd' }),
      ).rejects.toBeInstanceOf(ConflictException);
      expect(prisma.user.create).not.toHaveBeenCalled();
    });
  });

  describe('findAll', () => {
    it('returns a page of users with pagination metadata', async () => {
      prisma.user.findMany.mockResolvedValue([user]);
      prisma.user.count.mockResolvedValue(41);
      const query = Object.assign(new PaginationQueryDto(), { page: 3, limit: 20 });

      const result = await service.findAll(query);

      expect(prisma.user.findMany).toHaveBeenCalledWith(
        expect.objectContaining({ skip: 40, take: 20 }),
      );
      expect(result.data[0]).toBeInstanceOf(UserEntity);
      expect(result.meta).toEqual({ page: 3, limit: 20, total: 41, totalPages: 3 });
    });
  });

  describe('findById', () => {
    it('throws when the user does not exist', async () => {
      prisma.user.findUnique.mockResolvedValue(null);

      await expect(service.findById(user.id)).rejects.toBeInstanceOf(NotFoundException);
    });
  });

  describe('updateRole', () => {
    it('updates the role of an existing user', async () => {
      prisma.user.findUnique.mockResolvedValue(user);
      prisma.user.update.mockResolvedValue({ ...user, role: Role.ADMIN });

      const updated = await service.updateRole(user.id, Role.ADMIN);

      expect(updated.role).toBe(Role.ADMIN);
    });
  });

  describe('remove', () => {
    it('does not delete a missing user', async () => {
      prisma.user.findUnique.mockResolvedValue(null);

      await expect(service.remove(user.id)).rejects.toBeInstanceOf(NotFoundException);
      expect(prisma.user.delete).not.toHaveBeenCalled();
    });
  });
});
