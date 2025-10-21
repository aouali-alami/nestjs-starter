import { Inject, Injectable } from '@nestjs/common';
import { ConfigType } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { Request } from 'express';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { jwtConfig } from '../../config';
import { RefreshPrincipal, RefreshTokenPayload } from '../interfaces';

export const JWT_REFRESH_STRATEGY = 'jwt-refresh';
const REFRESH_TOKEN_FIELD = 'refreshToken';

@Injectable()
export class JwtRefreshStrategy extends PassportStrategy(Strategy, JWT_REFRESH_STRATEGY) {
  constructor(@Inject(jwtConfig.KEY) config: ConfigType<typeof jwtConfig>) {
    super({
      jwtFromRequest: ExtractJwt.fromBodyField(REFRESH_TOKEN_FIELD),
      ignoreExpiration: false,
      secretOrKey: config.refreshSecret,
      passReqToCallback: true,
    });
  }

  validate(request: Request, payload: RefreshTokenPayload): RefreshPrincipal {
    const body = request.body as Record<string, string>;
    return { userId: payload.sub, tokenId: payload.jti, refreshToken: body[REFRESH_TOKEN_FIELD] };
  }
}
