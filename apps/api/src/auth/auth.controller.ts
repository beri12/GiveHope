import { Body, Controller, HttpCode, Post, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import type { Request } from 'express';
import { AuthService } from './auth.service';
import { LoginDto, RefreshDto, RegisterDto } from './dto/auth.dto';
import { JwtAuthGuard } from './guards';
import { CurrentUser, AuthUser } from './decorators';

const ctx = (req: Request) => ({ ip: req.ip, userAgent: req.headers['user-agent'] });
const AUTH_LIMIT = { default: { limit: Number(process.env.AUTH_THROTTLE_LIMIT ?? 10), ttl: 60_000 } };

@ApiTags('auth')
@Controller('auth')
export class AuthController {
  constructor(private auth: AuthService) {}

  @Post('register') @Throttle(AUTH_LIMIT)
  register(@Body() dto: RegisterDto, @Req() req: Request) {
    return this.auth.register(dto, ctx(req));
  }

  @Post('login') @HttpCode(200) @Throttle(AUTH_LIMIT)
  login(@Body() dto: LoginDto, @Req() req: Request) {
    return this.auth.login(dto, ctx(req));
  }

  @Post('refresh') @HttpCode(200)
  refresh(@Body() dto: RefreshDto, @Req() req: Request) {
    return this.auth.refresh(dto.refreshToken, ctx(req));
  }

  @Post('logout') @HttpCode(200) @UseGuards(JwtAuthGuard) @ApiBearerAuth()
  logout(@CurrentUser() user: AuthUser) {
    return this.auth.logout(user.id, user.sid);
  }
}
