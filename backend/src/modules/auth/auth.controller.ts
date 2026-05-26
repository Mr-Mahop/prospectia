import { Controller, Post, Body, Get, Req, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { AuthGuard } from '@nestjs/passport';
import { AuthService } from './auth.service';
import { RegisterDto, LoginDto, Enable2FADto } from './dto/auth.dto';

@ApiTags('auth')
@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('register')
  @ApiOperation({ summary: 'Créer un compte' })
  register(@Body() dto: RegisterDto) {
    return this.authService.register(dto);
  }

  @Post('login')
  @ApiOperation({ summary: 'Se connecter (+ 2FA si activé)' })
  login(@Body() dto: LoginDto) {
    return this.authService.login(dto);
  }

  @Get('2fa/setup')
  @UseGuards(AuthGuard('jwt'))
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Générer le QR code 2FA' })
  setup2FA(@Req() req: any) {
    return this.authService.setup2FA(req.user.sub);
  }

  @Post('2fa/enable')
  @UseGuards(AuthGuard('jwt'))
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Activer la 2FA avec le code TOTP' })
  enable2FA(@Req() req: any, @Body() dto: Enable2FADto) {
    return this.authService.enable2FA(req.user.sub, dto.totpCode);
  }
}