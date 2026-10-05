import { ConflictException, Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Role } from '@prisma/client';
import * as bcrypt from 'bcrypt';
import { PrismaService } from '../prisma/prisma.service';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';

const publicUserSelect = {
  id: true,
  email: true,
  phone: true,
  fullName: true,
  role: true,
  isVerified: true,
  createdAt: true,
} as const;

@Injectable()
export class AuthService {
  constructor(private prisma: PrismaService, private jwt: JwtService) {}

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
    const valid = user ? await bcrypt.compare(dto.password, user.password) : false;
    if (!user || !valid || !user.isActive) {
      throw new UnauthorizedException('Invalid email or password');
    }

    const { password: _pw, ...safeUser } = user;
    return { user: safeUser, accessToken: this.signToken(user) };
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
