import {
  Body,
  Controller,
  Delete,
  ForbiddenException,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Patch,
  Query,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiForbiddenResponse,
  ApiNotFoundResponse,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { Role } from '@prisma/client';
import { CurrentUser, Roles } from '../common/decorators';
import { PaginationQueryDto } from '../common/dto';
import { PaginatedUsersDto, UpdateProfileDto, UpdateRoleDto } from './dto';
import { UserEntity } from './entities/user.entity';
import { UsersService } from './users.service';

@ApiTags('users')
@ApiBearerAuth()
@ApiUnauthorizedResponse({ description: 'Missing or invalid access token' })
@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  /** Get the profile of the authenticated user */
  @Get('me')
  me(@CurrentUser('id') userId: string): Promise<UserEntity> {
    return this.usersService.findById(userId);
  }

  /** Update the name and/or password of the authenticated user */
  @Patch('me')
  updateMe(@CurrentUser('id') userId: string, @Body() dto: UpdateProfileDto): Promise<UserEntity> {
    return this.usersService.updateProfile(userId, dto);
  }

  /** List users (admin only) */
  @Get()
  @Roles(Role.ADMIN)
  @ApiForbiddenResponse({ description: 'Requires the ADMIN role' })
  findAll(@Query() query: PaginationQueryDto): Promise<PaginatedUsersDto> {
    return this.usersService.findAll(query);
  }

  /** Get a user by id (admin only) */
  @Get(':id')
  @Roles(Role.ADMIN)
  @ApiForbiddenResponse({ description: 'Requires the ADMIN role' })
  @ApiNotFoundResponse({ description: 'User not found' })
  findOne(@Param('id', ParseUUIDPipe) id: string): Promise<UserEntity> {
    return this.usersService.findById(id);
  }

  /** Change the role of a user (admin only) */
  @Patch(':id/role')
  @Roles(Role.ADMIN)
  @ApiForbiddenResponse({ description: 'Requires the ADMIN role, or targets yourself' })
  @ApiNotFoundResponse({ description: 'User not found' })
  updateRole(
    @CurrentUser('id') currentUserId: string,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() { role }: UpdateRoleDto,
  ): Promise<UserEntity> {
    this.assertNotSelf(currentUserId, id);
    return this.usersService.updateRole(id, role);
  }

  /** Delete a user (admin only) */
  @Delete(':id')
  @Roles(Role.ADMIN)
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiForbiddenResponse({ description: 'Requires the ADMIN role, or targets yourself' })
  @ApiNotFoundResponse({ description: 'User not found' })
  remove(
    @CurrentUser('id') currentUserId: string,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<void> {
    this.assertNotSelf(currentUserId, id);
    return this.usersService.remove(id);
  }

  /** Prevents admins from locking themselves out. */
  private assertNotSelf(currentUserId: string, targetId: string): void {
    if (currentUserId === targetId) {
      throw new ForbiddenException('You cannot perform this action on your own account');
    }
  }
}
