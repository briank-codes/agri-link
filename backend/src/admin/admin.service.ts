import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { AdminOrdersQueryDto, AdminUsersQueryDto } from './dto/admin-query.dto';

const userSelect = {
  id: true,
  email: true,
  phone: true,
  fullName: true,
  role: true,
  isVerified: true,
  isActive: true,
  createdAt: true,
  updatedAt: true,
  farmerProfile: { select: { county: true, location: true, farmSize: true, mainCrops: true } },
  buyerProfile: { select: { county: true, businessName: true } },
  agrovetProfile: { select: { shopName: true, county: true, location: true, licenseNo: true } },
} as const;

@Injectable()
export class AdminService {
  constructor(private prisma: PrismaService) {}

  async listUsers(q: AdminUsersQueryDto) {
    const page = q.page ?? 1;
    const limit = q.limit ?? 20;

    const where: Prisma.UserWhereInput = {
      ...(q.role ? { role: q.role } : {}),
      ...(q.isVerified !== undefined ? { isVerified: q.isVerified } : {}),
      ...(q.search
        ? {
            OR: [
              { email: { contains: q.search, mode: 'insensitive' } },
              { fullName: { contains: q.search, mode: 'insensitive' } },
              { phone: { contains: q.search, mode: 'insensitive' } },
            ],
          }
        : {}),
    };

    const [total, data] = await this.prisma.$transaction([
      this.prisma.user.count({ where }),
      this.prisma.user.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
        select: userSelect,
      }),
    ]);

    return { data, meta: { total, page, limit, totalPages: Math.ceil(total / limit) } };
  }

    async setUserFlag(
    id: string,
    field: 'isVerified' | 'isActive',
    value: boolean,
    actorId: string,
  ) {
    const user = await this.prisma.user.findUnique({
      where: { id },
      select: { id: true, role: true },
    });
    if (!user) throw new NotFoundException('User not found');

    if (field === 'isActive' && value === false) {
      if (user.id === actorId) {
        throw new ForbiddenException('You cannot deactivate your own account');
      }
      if (user.role === 'ADMIN') {
        throw new ForbiddenException('Admin accounts cannot be deactivated here');
      }
    }

    return this.prisma.user.update({
      where: { id },
      data: { [field]: value },
      select: userSelect,
    });
  }

  async listOrders(q: AdminOrdersQueryDto) {
    const page = q.page ?? 1;
    const limit = q.limit ?? 20;
    const where: Prisma.OrderWhereInput = q.status ? { status: q.status } : {};

    const [total, data] = await this.prisma.$transaction([
      this.prisma.order.count({ where }),
      this.prisma.order.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
        include: {
          buyer: { select: { id: true, fullName: true, email: true } },
          seller: { select: { id: true, fullName: true, email: true } },
          items: true,
        },
      }),
    ]);

    return { data, meta: { total, page, limit, totalPages: Math.ceil(total / limit) } };
  }
}
