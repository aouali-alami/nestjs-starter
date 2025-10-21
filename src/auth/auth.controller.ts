import { Body, Controller, HttpCode, HttpStatus, Post, UseGuards } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiConflictResponse,
  ApiNoContentResponse,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { CurrentUser, Public } from '../common/decorators';
import { AuthService } from './auth.service';
import { AuthResponseDto, AuthTokensDto, LoginDto, RefreshTokenDto, RegisterDto } from './dto';
import { JwtRefreshGuard } from './guards';
import { RefreshPrincipal } from './interfaces';

/** Stricter limit for credential endpoints to slow down brute-force attempts. */
const CREDENTIALS_THROTTLE = { default: { limit: 10, ttl: 60_000 } };

@ApiTags('auth')
@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  /** Create an account and start a session */
  @Public()
  @Throttle(CREDENTIALS_THROTTLE)
  @Post('register')
  @ApiConflictResponse({ description: 'Email is already registered' })
  register(@Body() dto: RegisterDto): Promise<AuthResponseDto> {
    return this.authService.register(dto);
  }

  /** Exchange credentials for an access and refresh token */
  @Public()
  @Throttle(CREDENTIALS_THROTTLE)
  @Post('login')
  @HttpCode(HttpStatus.OK)
  @ApiUnauthorizedResponse({ description: 'Invalid email or password' })
  login(@Body() dto: LoginDto): Promise<AuthResponseDto> {
    return this.authService.login(dto);
  }

  /** Rotate a refresh token: the presented token is revoked and a new pair is issued */
  @Public()
  @UseGuards(JwtRefreshGuard)
  @Post('refresh')
  @HttpCode(HttpStatus.OK)
  @ApiUnauthorizedResponse({ description: 'Invalid, expired or reused refresh token' })
  refresh(
    @Body() _dto: RefreshTokenDto,
    @CurrentUser() principal: RefreshPrincipal,
  ): Promise<AuthTokensDto> {
    return this.authService.refresh(principal);
  }

  /** Revoke the given refresh token */
  @ApiBearerAuth()
  @Post('logout')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiNoContentResponse()
  logout(
    @CurrentUser('id') userId: string,
    @Body() { refreshToken }: RefreshTokenDto,
  ): Promise<void> {
    return this.authService.logout(userId, refreshToken);
  }
}
