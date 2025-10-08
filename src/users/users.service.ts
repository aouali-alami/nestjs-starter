import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { Role, User } from '@prisma/client';
import { PaginationMetaDto, PaginationQueryDto } from '../common/dto';
import { hashPassword } from '../common/utils';
import { PrismaService } from '../prisma';
import { CreateUserDto, PaginatedUsersDto, UpdateProfileDto } from './dto';
import { UserEntity } from './entities/user.entity';

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  async create({ email, password, name }: CreateUserDto): Promise<UserEntity> {
    if (await this.findByEmail(email)) {
      throw new ConflictException('Email is already registered');
    }

    const user = await this.prisma.user.create({
      data: { email, name, passwordHash: await hashPassword(password) },
    });

    return new UserEntity(user);
  }

  async findAll({ page, limit, skip }: PaginationQueryDto): Promise<PaginatedUsersDto> {
    const [users, total] = await this.prisma.$transaction([
      this.prisma.user.findMany({ skip, take: limit, orderBy: { createdAt: 'desc' } }),
      this.prisma.user.count(),
    ]);

    return {
      data: users.map((user) => new UserEntity(user)),
      meta: PaginationMetaDto.from(page, limit, total),
    };
  }

  async findById(id: string): Promise<UserEntity> {
    const user = await this.prisma.user.findUnique({ where: { id } });
    if (!user) {
      throw new NotFoundException('User not found');
    }

    return new UserEntity(user);
  }

  /** Returns the raw record, including the password hash, for credential checks. */
  findByEmail(email: string): Promise<User | null> {
    return this.prisma.user.findUnique({ where: { email: email.toLowerCase() } });
  }

  async updateProfile(id: string, { name, password }: UpdateProfileDto): Promise<UserEntity> {
    await this.findById(id);

    const user = await this.prisma.user.update({
      where: { id },
      data: {
        name,
        passwordHash: password ? await hashPassword(password) : undefined,
      },
    });

    return new UserEntity(user);
  }

  async updateRole(id: string, role: Role): Promise<UserEntity> {
    await this.findById(id);

    const user = await this.prisma.user.update({ where: { id }, data: { role } });
    return new UserEntity(user);
  }

  async remove(id: string): Promise<void> {
    await this.findById(id);
    await this.prisma.user.delete({ where: { id } });
  }
}
