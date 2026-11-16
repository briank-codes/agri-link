import {
  BadRequestException,
  ConflictException,
  Injectable,
  Logger,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { Role } from '@prisma/client';
import * as bcrypt from 'bcrypt';
import { createHash, randomBytes } from 'node:crypto';
import { PrismaService } from '../prisma/prisma.service';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { ForgotPasswordDto } from './dto/forgot-password.dto';
import { ResetPasswordDto } from './dto/reset-password.dto';
import { MailService } from '../mail/mail.service';

const publicUserSelect = {
  id: true,
  email: true,
  phone: true,
  fullName: true,
  role: true,
  isVerified: true,
  createdAt: true,
} as const;
// Compared against when the email is unknown, so both paths cost the same time
const DUMMY_HASH = bcrypt.hashSync('dummy-password', 10);
@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    private prisma: PrismaService,
    private jwt: JwtService,
    private config: ConfigService,
    private mail: MailService,
  ) {}

  private signToken(user: { id: string; email: string; role: Role }) {
    return this.jwt.sign({ sub: user.id, email: user.email, role: user.role });
  }

  async register(dto: RegisterDto) {
    const existing = await this.prisma.user.findFirst({
      where: { OR: [{ email: dto.email }, ...(dto.phone ? [{ phone: dto.phone }] : [])] },
      select: { email: true },
    });
    if (existing) {
      throw new ConflictException('An account with this email or phone already exists');
    }

    const password = await bcrypt.hash(dto.password, 10);
    const role = dto.role as Role;

    // User + role-specific profile are created together in one transaction
    const user = await this.prisma.user.create({
      data: {
        email: dto.email,
        phone: dto.phone,
        fullName: dto.fullName,
        password,
        role,
        farmerProfile:
          role === Role.FARMER
            ? { create: { county: dto.county!, location: dto.location } }
            : undefined,
        buyerProfile:
          role === Role.BUYER
            ? { create: { county: dto.county, businessName: dto.businessName } }
            : undefined,
        agrovetProfile:
          role === Role.AGROVET
            ? {
                create: {
                  shopName: dto.shopName!,
                  county: dto.county!,
                  location: dto.location,
                },
              }
            : undefined,
      },
      select: publicUserSelect,
    });

    return { user, accessToken: this.signToken(user) };
  }

  async login(dto: LoginDto) {
    const user = await this.prisma.user.findUnique({ where: { email: dto.email } });

    // Same message for unknown email and wrong password (no account enumeration)
    const valid = await bcrypt.compare(dto.password, user?.password ?? DUMMY_HASH);
    if (!user || !valid || !user.isActive) {
      throw new UnauthorizedException('Invalid email or password');
    }

    const { password: _pw, ...safeUser } = user;
    return { user: safeUser, accessToken: this.signToken(user) };
  }

  async forgotPassword(dto: ForgotPasswordDto) {
    const user = await this.prisma.user.findUnique({
      where: { email: dto.email },
      select: { id: true, email: true, isActive: true },
    });

    if (user?.isActive) {
      const token = randomBytes(32).toString('hex');
      const tokenHash = createHash('sha256').update(token).digest('hex');
      await this.prisma.passwordResetToken.deleteMany({
        where: { userId: user.id, usedAt: null },
      });
      await this.prisma.passwordResetToken.create({
        data: {
          userId: user.id,
          tokenHash,
          expiresAt: new Date(Date.now() + 30 * 60 * 1000),
        },
      });

      const frontendUrl = this.config.get<string>('FRONTEND_URL') ?? 'http://localhost:3000';
      const resetLink = `${frontendUrl}/reset-password?token=${token}`;
      // Not awaited: response time and errors must not reveal whether the account exists.
      void this.mail
        .sendPasswordResetEmail(user.email, resetLink)
        .catch((err: Error) => this.logger.error('Reset email failed: ' + err.message));
    }

    return { message: 'If that email is registered, a reset link has been sent' };
  }

  async resetPassword(dto: ResetPasswordDto) {
    const tokenHash = createHash('sha256').update(dto.token).digest('hex');
    const now = new Date();
    const resetToken = await this.prisma.passwordResetToken.findUnique({
      where: { tokenHash },
    });

    if (!resetToken || resetToken.usedAt || resetToken.expiresAt <= now) {
      throw new BadRequestException('Invalid or expired reset link');
    }

    const password = await bcrypt.hash(dto.password, 10);
    await this.prisma.$transaction(async (transaction) => {
      const usedAt = new Date();
      const claimedToken = await transaction.passwordResetToken.updateMany({
        where: {
          id: resetToken.id,
          usedAt: null,
          expiresAt: { gt: usedAt },
        },
        data: { usedAt },
      });

      if (claimedToken.count !== 1) {
        throw new BadRequestException('Invalid or expired reset link');
      }

      await transaction.user.update({
        where: { id: resetToken.userId },
        data: { password },
      });
      await transaction.passwordResetToken.deleteMany({
        where: { userId: resetToken.userId, id: { not: resetToken.id } },
      });
    });

    return { message: 'Password has been reset' };
  }

  async me(userId: string) {
    return this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        ...publicUserSelect,
        farmerProfile: true,
        buyerProfile: true,
        agrovetProfile: true,
      },
    });
  }
}
