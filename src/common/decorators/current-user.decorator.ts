import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { AuthUser } from '../interfaces';

/**
 * Injects the authenticated user, or a single property of it.
 *
 * @example
 * me(@CurrentUser() user: AuthUser) {}
 * me(@CurrentUser('id') userId: string) {}
 */
export const CurrentUser = createParamDecorator(
  (property: keyof AuthUser | undefined, context: ExecutionContext) => {
    const { user } = context.switchToHttp().getRequest<{ user?: AuthUser }>();
    return property ? user?.[property] : user;
  },
);
