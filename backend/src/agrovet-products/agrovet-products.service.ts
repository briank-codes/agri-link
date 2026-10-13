import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CreateAgrovetProductDto } from './dto/create-agrovet-product.dto';
import { UpdateAgrovetProductDto } from './dto/update-agrovet-product.dto';
import { QueryAgrovetProductsDto } from './dto/query-agrovet-products.dto';

const agrovetInclude = {
  agrovet: {
    select: {
      id: true,
      fullName: true,
      isVerified: true,
      agrovetProfile: { select: { shopName: true, county: true } },
    },
  },
} as const;

@Injectable()
export class AgrovetProductsService {
  constructor(private prisma: PrismaService) {}

  create(agrovetId: string, dto: CreateAgrovetProductDto) {
    return this.prisma.agrovetProduct.create({
      data: { ...dto, agrovetId },
      include: agrovetInclude,
    });
  }

  // Marketplace: only available products that are in stock
  findAll(q: QueryAgrovetProductsDto) {
    return this.paginate(this.buildWhere(q, { isAvailable: true, stock: { gt: 0 } }), q);
  }

  // The shop owner's own products, including hidden and sold-out ones
  findMine(agrovetId: string, q: QueryAgrovetProductsDto) {
    return this.paginate(this.buildWhere(q, { agrovetId }), q);
  }

  private buildWhere(q: QueryAgrovetProductsDto, base: Prisma.AgrovetProductWhereInput) {
    const where: Prisma.AgrovetProductWhereInput = { ...base };
    if (q.category) where.category = { contains: q.category, mode: 'insensitive' };
    if (q.search) {
      where.OR = [
        { name: { contains: q.search, mode: 'insensitive' } },
        { category: { contains: q.search, mode: 'insensitive' } },
      ];
    }
    return where;
  }

  private async paginate(where: Prisma.AgrovetProductWhereInput, q: QueryAgrovetProductsDto) {
    const page = q.page ?? 1;
    const limit = q.limit ?? 12;
    const [total, data] = await this.prisma.$transaction([
      this.prisma.agrovetProduct.count({ where }),
      this.prisma.agrovetProduct.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
        include: agrovetInclude,
      }),
    ]);
    return { data, meta: { total, page, limit, totalPages: Math.ceil(total / limit) } };
  }

  async update(id: string, agrovetId: string, dto: UpdateAgrovetProductDto) {
    await this.assertOwner(id, agrovetId);
    return this.prisma.agrovetProduct.update({
      where: { id },
      data: dto,
      include: agrovetInclude,
    });
  }

  async remove(id: string, agrovetId: string) {
    await this.assertOwner(id, agrovetId);

    // Past orders reference this product, so hide it instead of deleting
    const used = await this.prisma.orderItem.count({ where: { agrovetProductId: id } });
    if (used > 0) {
      await this.prisma.agrovetProduct.update({ where: { id }, data: { isAvailable: false } });
      return { deleted: false, archived: true, message: 'Has past orders, so it was hidden instead of deleted' };
    }
    await this.prisma.agrovetProduct.delete({ where: { id } });
    return { deleted: true };
  }

  private async assertOwner(id: string, agrovetId: string) {
    const product = await this.prisma.agrovetProduct.findUnique({
      where: { id },
      select: { agrovetId: true },
    });
    if (!product) throw new NotFoundException('Product not found');
    if (product.agrovetId !== agrovetId) {
      throw new ForbiddenException('You can only modify your own products');
    }
  }
}
