import { Role } from '@prisma/client';

export interface AccessTokenPayload {
  sub: string;
  email: string;
  role: Role;
}

export interface RefreshTokenPayload {
  sub: string;
  jti: string;
}

/** Attached to `request.user` by the refresh-token strategy. */
export interface RefreshPrincipal {
  userId: string;
  tokenId: string;
  refreshToken: string;
}
