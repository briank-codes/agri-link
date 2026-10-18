import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { OrderStatus, Prisma, Role } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CreateOrderDto } from './dto/create-order.dto';
import { CreateAgrovetOrderDto } from './dto/create-agrovet-order.dto';
import { QueryOrdersDto } from './dto/query-orders.dto';
import type { AuthUser } from '../auth/decorators/current-user.decorator';

const orderInclude = {
  items: true,
  buyer: { select: { id: true, fullName: true, phone: true } },
  seller: { select: { id: true, fullName: true, phone: true } },
} as const;

type Transitions = Partial<Record<OrderStatus, OrderStatus[]>>;

// What the SELLER (farmer) may do
const SELLER_TRANSITIONS: Transitions = {
  [OrderStatus.PENDING]: [OrderStatus.CONFIRMED, OrderStatus.REJECTED],
  [OrderStatus.CONFIRMED]: [OrderStatus.DELIVERED],
};

// What the BUYER may do
const BUYER_TRANSITIONS: Transitions = {
  [OrderStatus.PENDING]: [OrderStatus.CANCELLED],
  [OrderStatus.CONFIRMED]: [OrderStatus.DELIVERED],
};

@Injectable()
export class OrdersService {
  constructor(private prisma: PrismaService) {}

  async create(buyerId: string, dto: CreateOrderDto) {
    const produce = await this.prisma.produce.findUnique({ where: { id: dto.produceId } });
    if (!produce) throw new NotFoundException('Produce not found');
    if (!produce.isAvailable || produce.quantity.lte(0)) {
      throw new BadRequestException('This produce is no longer available');
    }

    const qty = new Prisma.Decimal(dto.quantity);
    if (qty.gt(produce.quantity)) {
      throw new BadRequestException(`Only ${produce.quantity} ${produce.unit} available`);
    }

    const subtotal = produce.price.mul(qty); // server-side total
    const buyer = await this.prisma.user.findUnique({
      where: { id: buyerId },
      select: { fullName: true },
    });

    return this.prisma.$transaction(async (tx) => {
      const order = await tx.order.create({
        data: {
          type: 'PRODUCE_ORDER',
          buyerId,
          sellerId: produce.farmerId,
          totalAmount: subtotal,
          note: dto.note,
          items: {
            create: {
              produceId: produce.id,
              itemName: produce.cropType,    // snapshots survive later edits
              quantity: qty,
              unitPrice: produce.price,
              subtotal,
            },
          },
        },
        include: orderInclude,
      });

      await tx.notification.create({
        data: {
          userId: produce.farmerId,
          title: 'New order',
          body: `${buyer?.fullName ?? 'A buyer'} ordered ${qty} ${produce.unit} of ${produce.cropType}`,
        },
      });

      return order;
    });
  }

  async createAgrovetOrder(buyerId: string, dto: CreateAgrovetOrderDto) {
    const product = await this.prisma.agrovetProduct.findUnique({
      where: { id: dto.agrovetProductId },
    });
    if (!product) throw new NotFoundException('Agrovet product not found');
    if (!product.isAvailable || product.stock <= 0) {
      throw new BadRequestException('This agrovet product is no longer available');
    }
    if (dto.quantity > product.stock) {
      throw new BadRequestException(`Only ${product.stock} ${product.unitLabel} available`);
    }

    const quantity = new Prisma.Decimal(dto.quantity);
    const subtotal = product.price.mul(quantity);
    const buyer = await this.prisma.user.findUnique({
      where: { id: buyerId },
      select: { fullName: true },
    });

    return this.prisma.$transaction(async (tx) => {
      const order = await tx.order.create({
        data: {
          type: 'AGROVET_ORDER',
          buyerId,
          sellerId: product.agrovetId,
          totalAmount: subtotal,
          items: {
            create: {
              agrovetProductId: product.id,
              itemName: product.name,
              quantity,
              unitPrice: product.price,
              subtotal,
            },
          },
        },
        include: orderInclude,
      });

      await tx.notification.create({
        data: {
          userId: product.agrovetId,
          title: 'New order',
          body: `${buyer?.fullName ?? 'A farmer'} ordered ${quantity} ${product.unitLabel} of ${product.name}`,
        },
      });

      return order;
    });
  }

  findForSeller(sellerId: string, q: QueryOrdersDto) {
    return this.paginate({ sellerId, ...(q.status && { status: q.status }) }, q);
  }

  findForBuyer(buyerId: string, q: QueryOrdersDto) {
    return this.paginate({ buyerId, ...(q.status && { status: q.status }) }, q);
  }

  async findOne(id: string, user: AuthUser) {
    const order = await this.prisma.order.findUnique({ where: { id }, include: orderInclude });
    if (!order) throw new NotFoundException('Order not found');
    const isParty = order.buyerId === user.id || order.sellerId === user.id;
    if (!isParty && user.role !== Role.ADMIN) {
      throw new ForbiddenException('This is not your order');
    }
    return order;
  }

  async updateStatus(orderId: string, user: AuthUser, next: OrderStatus) {
    const order = await this.prisma.order.findUnique({
      where: { id: orderId },
      include: { items: true },
    });
    if (!order) throw new NotFoundException('Order not found');

    const isSeller = order.sellerId === user.id;
    const isBuyer = order.buyerId === user.id;
    if (!isSeller && !isBuyer) throw new ForbiddenException('This is not your order');

    const allowed = (isSeller ? SELLER_TRANSITIONS : BUYER_TRANSITIONS)[order.status] ?? [];
    if (!allowed.includes(next)) {
      throw new BadRequestException(`You cannot change an order from ${order.status} to ${next}`);
    }

    return this.prisma.$transaction(async (tx) => {
      // Only succeeds if the status is still what we read: stops double-clicks / races
      const claimed = await tx.order.updateMany({
        where: { id: order.id, status: order.status },
        data: { status: next },
      });
      if (claimed.count === 0) {
        throw new ConflictException('This order was just updated. Refresh and try again');
      }

      if (next === OrderStatus.CONFIRMED) {
        for (const item of order.items) {
          if (item.agrovetProductId) {
            const quantity = item.quantity.toNumber();
            const dec = await tx.agrovetProduct.updateMany({
              where: { id: item.agrovetProductId, stock: { gte: quantity } },
              data: { stock: { decrement: quantity } },
            });
            if (dec.count === 0) {
              throw new BadRequestException(`Not enough stock left for ${item.itemName}`);
            }
          } else if (item.produceId) {
            const dec = await tx.produce.updateMany({
              where: { id: item.produceId, quantity: { gte: item.quantity } },
              data: { quantity: { decrement: item.quantity } },
            });
            if (dec.count === 0) {
              throw new BadRequestException(`Not enough stock left for ${item.itemName}`);
            }
          }
        }
      }

      await tx.notification.create({
        data: {
          userId: isSeller ? order.buyerId : order.sellerId,
          title: `Order ${next.toLowerCase()}`,
          body: `Order #${order.id.slice(-6)} (${order.items[0]?.itemName ?? 'items'}) is now ${next}`,
        },
      });

      return tx.order.findUniqueOrThrow({ where: { id: order.id }, include: orderInclude });
    });
  }

  private async paginate(where: Prisma.OrderWhereInput, q: QueryOrdersDto) {
    const page = q.page ?? 1;
    const limit = q.limit ?? 10;
    const [total, data] = await this.prisma.$transaction([
      this.prisma.order.count({ where }),
      this.prisma.order.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
        include: orderInclude,
      }),
    ]);
    return { data, meta: { total, page, limit, totalPages: Math.ceil(total / limit) } };
  }
}
