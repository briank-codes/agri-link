import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CreateProduceDto } from './dto/create-produce.dto';
import { UpdateProduceDto } from './dto/update-produce.dto';
import { QueryProduceDto } from './dto/query-produce.dto';

const farmerInclude = {
  farmer: { select: { id: true, fullName: true, isVerified: true } },
} as const;

@Injectable()
export class ProduceService {
  constructor(private prisma: PrismaService) {}

  create(farmerId: string, dto: CreateProduceDto) {
    // farmerId always comes from the JWT, never from the request body
    return this.prisma.produce.create({
      data: { ...dto, farmerId },
      include: farmerInclude,
    });
  }

  // Marketplace: only in-stock, available produce
  findAll(q: QueryProduceDto) {
    return this.paginate(
      this.buildWhere(q, { isAvailable: true, quantity: { gt: 0 } }),
      q,
    );
  }

  // Farmer's own listings (includes unavailable/sold-out)
  findMine(farmerId: string, q: QueryProduceDto) {
    return this.paginate(this.buildWhere(q, { farmerId }), q);
  }

  async findOne(id: string) {
    const produce = await this.prisma.produce.findUnique({
      where: { id },
      include: farmerInclude,
    });
    if (!produce) throw new NotFoundException('Produce not found');
    return produce;
  }

  async update(id: string, farmerId: string, dto: UpdateProduceDto) {
    await this.assertOwner(id, farmerId);
    return this.prisma.produce.update({
      where: { id },
      data: dto,
      include: farmerInclude,
    });
  }

  async remove(id: string, farmerId: string) {
    await this.assertOwner(id, farmerId);

    // Past orders reference this produce, so hide it instead of deleting
    const used = await this.prisma.orderItem.count({ where: { produceId: id } });
    if (used > 0) {
      await this.prisma.produce.update({ where: { id }, data: { isAvailable: false } });
      return { deleted: false, archived: true, message: 'Has past orders, so it was hidden from the marketplace instead' };
    }
    await this.prisma.produce.delete({ where: { id } });
    return { deleted: true };
  }

  // ───────── helpers ─────────
  private async assertOwner(id: string, farmerId: string) {
    const produce = await this.prisma.produce.findUnique({
      where: { id },
      select: { farmerId: true },
    });
    if (!produce) throw new NotFoundException('Produce not found');
    if (produce.farmerId !== farmerId) {
      throw new ForbiddenException('You can only modify your own produce');
    }
  }

  private buildWhere(q: QueryProduceDto, base: Prisma.ProduceWhereInput) {
    const where: Prisma.ProduceWhereInput = { ...base };
    if (q.crop) where.cropType = { contains: q.crop, mode: 'insensitive' };
    if (q.county) where.county = q.county;
    if (q.minPrice !== undefined || q.maxPrice !== undefined) {
      where.price = { gte: q.minPrice, lte: q.maxPrice };
    }
    if (q.search) {
      where.OR = [
        { cropType: { contains: q.search, mode: 'insensitive' } },
        { county: { contains: q.search, mode: 'insensitive' } },
        { location: { contains: q.search, mode: 'insensitive' } },
        { description: { contains: q.search, mode: 'insensitive' } },
      ];
    }
    return where;
  }

  private async paginate(where: Prisma.ProduceWhereInput, q: QueryProduceDto) {
    const page = q.page ?? 1;
    const limit = q.limit ?? 12;
    const orderBy: Prisma.ProduceOrderByWithRelationInput =
      q.sort === 'price_asc' ? { price: 'asc' }
      : q.sort === 'price_desc' ? { price: 'desc' }
      : { createdAt: 'desc' };

    const [total, data] = await this.prisma.$transaction([
      this.prisma.produce.count({ where }),
      this.prisma.produce.findMany({
        where,
        orderBy,
        skip: (page - 1) * limit,
        take: limit,
        include: farmerInclude,
      }),
    ]);

    return { data, meta: { total, page, limit, totalPages: Math.ceil(total / limit) } };
  }
}
