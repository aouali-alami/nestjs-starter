import { Injectable, UnauthorizedException } from '@nestjs/common';
import { hashPassword, verifyPassword } from '../common/utils';
import { UserEntity } from '../users/entities/user.entity';
import { UsersService } from '../users/users.service';
import { AuthResponseDto, AuthTokensDto, LoginDto, RegisterDto } from './dto';
import { RefreshPrincipal } from './interfaces';
import { TokenService } from './token.service';

@Injectable()
export class AuthService {
  /**
   * Compared against when the email is unknown so that login takes the same
   * time whether or not an account exists (prevents user enumeration).
   */
  private readonly dummyHash = hashPassword('timing-attack-mitigation');

  constructor(
    private readonly users: UsersService,
    private readonly tokens: TokenService,
  ) {}

  async register(dto: RegisterDto): Promise<AuthResponseDto> {
    const user = await this.users.create(dto);
    return { user, ...(await this.tokens.issue(user)) };
  }

  async login({ email, password }: LoginDto): Promise<AuthResponseDto> {
    const user = await this.users.findByEmail(email);
    const passwordHash = user?.passwordHash ?? (await this.dummyHash);
    const isValid = await verifyPassword(password, passwordHash);

    if (!user || !isValid) {
      throw new UnauthorizedException('Invalid email or password');
    }

    return { user: new UserEntity(user), ...(await this.tokens.issue(user)) };
  }

  refresh({ userId, tokenId, refreshToken }: RefreshPrincipal): Promise<AuthTokensDto> {
    return this.tokens.rotate(userId, tokenId, refreshToken);
  }

  logout(userId: string, refreshToken: string): Promise<void> {
    return this.tokens.revoke(userId, refreshToken);
  }
}
