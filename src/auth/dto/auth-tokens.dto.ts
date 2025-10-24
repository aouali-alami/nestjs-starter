import { UserEntity } from '../../users/entities/user.entity';

export class AuthTokensDto {
  accessToken: string;
  refreshToken: string;
  /** @example Bearer */
  tokenType: 'Bearer';
  /** Access token lifetime, e.g. `15m` */
  expiresIn: string;
}

export class AuthResponseDto extends AuthTokensDto {
  user: UserEntity;
}
