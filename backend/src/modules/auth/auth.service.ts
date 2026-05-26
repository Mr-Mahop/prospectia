import { Injectable, UnauthorizedException, ConflictException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import * as bcrypt from 'bcryptjs';
import * as speakeasy from 'speakeasy';
import * as QRCode from 'qrcode';
import { PrismaService } from '../../database/prisma.service';
import { RegisterDto, LoginDto } from './dto/auth.dto';

@Injectable()
export class AuthService {
  constructor(
    private prisma: PrismaService,
    private jwt: JwtService,
    private config: ConfigService,
  ) {}

  async register(dto: RegisterDto) {
    const existing = await this.prisma.user.findUnique({ where: { email: dto.email } });
    if (existing) throw new ConflictException('Email deja utilise');
    const hash = await bcrypt.hash(dto.password, 12);
    const user = await this.prisma.user.create({
      data: { email: dto.email, passwordHash: hash },
    });
    return { user: { id: user.id, email: user.email }, token: this.signToken(user.id, user.email) };
  }

  async login(dto: LoginDto) {
    const user = await this.prisma.user.findUnique({ where: { email: dto.email } });
    if (!user) throw new UnauthorizedException('Email ou mot de passe incorrect');
    const valid = await bcrypt.compare(dto.password, user.passwordHash);
    if (!valid) throw new UnauthorizedException('Email ou mot de passe incorrect');
    if (user.totpEnabled) {
      if (!dto.totpCode) return { requires2FA: true, message: 'Code 2FA requis' };
      const verified = speakeasy.totp.verify({
        secret: user.totpSecret as string,
        encoding: 'base32',
        token: dto.totpCode,
        window: 1,
      });
      if (!verified) throw new UnauthorizedException('Code 2FA invalide');
    }
    return { user: { id: user.id, email: user.email }, token: this.signToken(user.id, user.email) };
  }

  async setup2FA(userId: string) {
    const secret = speakeasy.generateSecret({ name: 'ProspectIA', length: 20 });
    await this.prisma.user.update({ where: { id: userId }, data: { totpSecret: secret.base32 } });
    const qrCode = await QRCode.toDataURL(secret.otpauth_url as string);
    return { secret: secret.base32, qrCode };
  }

  async enable2FA(userId: string, totpCode: string) {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    const verified = speakeasy.totp.verify({
      secret: user!.totpSecret as string,
      encoding: 'base32',
      token: totpCode,
      window: 1,
    });
    if (!verified) throw new UnauthorizedException('Code 2FA invalide');
    await this.prisma.user.update({ where: { id: userId }, data: { totpEnabled: true } });
    return { message: '2FA active' };
  }

  private signToken(userId: string, email: string) {
    return this.jwt.sign({ sub: userId, email });
  }
}
