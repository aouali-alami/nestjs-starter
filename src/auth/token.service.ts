import { Inject, Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigType } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { User } from '@prisma/client';
import { createHash, randomUUID, timingSafeEqual } from 'node:crypto';
import { jwtConfig } from '../config';
import { PrismaService } from '../prisma';
import { AuthTokensDto } from './dto';
import { AccessTokenPayload, RefreshTokenPayload } from './interfaces';

type TokenSubject = Pick<User, 'id' | 'email' | 'role'>;

/**
 * Issues access/refresh token pairs and manages refresh-token sessions.
 *
 * Refresh tokens are single-use: every refresh revokes the presented token and
 * issues a new pair. Presenting an already-revoked token is treated as theft
 * and revokes every session of that user.
 */
@Injectable()
export class TokenService {
  constructor(
    private readonly jwt: JwtService,
    private readonly prisma: PrismaService,
    @Inject(jwtConfig.KEY) private readonly config: ConfigType<typeof jwtConfig>,
  ) {}

  async issue(user: TokenSubject): Promise<AuthTokensDto> {
    const tokenId = randomUUID();
    const accessPayload: AccessTokenPayload = { sub: user.id, email: user.email, role: user.role };

    const [accessToken, refreshToken] = await Promise.all([
      this.jwt.signAsync(accessPayload, {
        secret: this.config.accessSecret,
        expiresIn: this.config.accessExpiresIn,
      }),
      this.jwt.signAsync(
        { sub: user.id },
        {
          secret: this.config.refreshSecret,
          expiresIn: this.config.refreshExpiresIn,
          jwtid: tokenId,
        },
      ),
    ]);

    const { exp } = this.jwt.decode<{ exp: number }>(refreshToken);
    await this.prisma.refreshToken.create({
      data: {
        id: tokenId,
        userId: user.id,
        tokenHash: this.hash(refreshToken),
        expiresAt: new Date(exp * 1000),
      },
    });

    return {
      accessToken,
      refreshToken,
      tokenType: 'Bearer',
      expiresIn: this.config.accessExpiresIn,
    };
  }

  async rotate(userId: string, tokenId: string, refreshToken: string): Promise<AuthTokensDto> {
    const stored = await this.prisma.refreshToken.findUnique({
      where: { id: tokenId },
      include: { user: true },
    });

    if (!stored || stored.userId !== userId || !this.matches(refreshToken, stored.tokenHash)) {
      throw new UnauthorizedException('Invalid refresh token');
    }

    if (stored.expiresAt <= new Date()) {
      throw new UnauthorizedException('Refresh token has expired');
    }

    // Conditional update makes revocation atomic: two concurrent refreshes with
    // the same token cannot both succeed.
    const { count } = await this.prisma.refreshToken.updateMany({
      where: { id: tokenId, revokedAt: null },
      data: { revokedAt: new Date() },
    });

    if (count === 0) {
      await this.revokeAll(userId);
      throw new UnauthorizedException('Refresh token reuse detected');
    }

    return this.issue(stored.user);
  }

  /** Revokes the session of the given refresh token. Invalid tokens are ignored. */
  async revoke(userId: string, refreshToken: string): Promise<void> {
    const payload = await this.jwt
      .verifyAsync<RefreshTokenPayload>(refreshToken, { secret: this.config.refreshSecret })
      .catch(() => null);

    if (!payload || payload.sub !== userId) {
      return;
    }

    await this.prisma.refreshToken.updateMany({
      where: { id: payload.jti, userId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
  }

  async revokeAll(userId: string): Promise<void> {
    await this.prisma.refreshToken.updateMany({
      where: { userId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
  }

  private hash(token: string): string {
    return createHash('sha256').update(token).digest('hex');
  }

  private matches(token: string, expectedHash: string): boolean {
    const actual = Buffer.from(this.hash(token));
    const expected = Buffer.from(expectedHash);
    return actual.length === expected.length && timingSafeEqual(actual, expected);
  }
}
