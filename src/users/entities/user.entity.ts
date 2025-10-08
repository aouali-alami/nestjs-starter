import { ApiHideProperty, ApiProperty } from '@nestjs/swagger';
import { Role, User } from '@prisma/client';
import { Exclude } from 'class-transformer';

/** Public representation of a user. The password hash is never serialized. */
export class UserEntity implements User {
  id: string;
  email: string;
  name: string | null;

  @ApiProperty({ enum: Role, enumName: 'Role' })
  role: Role;

  createdAt: Date;
  updatedAt: Date;

  @ApiHideProperty()
  @Exclude()
  passwordHash: string;

  constructor(user: User) {
    Object.assign(this, user);
  }
}
