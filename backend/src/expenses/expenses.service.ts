import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { OrderStatus, OrderType, Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CreateExpenseDto } from './dto/create-expense.dto';
import { UpdateExpenseDto } from './dto/update-expense.dto';
import { QueryExpensesDto } from './dto/query-expenses.dto';
import { SummaryQueryDto } from './dto/summary-query.dto';

const ZERO = new Prisma.Decimal(0);

@Injectable()
export class ExpensesService {
  constructor(private prisma: PrismaService) {}

  create(farmerId: string, dto: CreateExpenseDto) {
    // farmerId always comes from the JWT, never from the request body
    return this.prisma.expense.create({ data: { ...this.toData(dto), farmerId } as Prisma.ExpenseUncheckedCreateInput });
  }

  async findAll(farmerId: string, q: QueryExpensesDto) {
    const page = q.page ?? 1;
    const limit = q.limit ?? 20;
    const where: Prisma.ExpenseWhereInput = {
      farmerId,
      ...(q.season ? { season: q.season } : {}),
      ...(q.category ? { category: q.category } : {}),
    };

    const [total, data, agg] = await Promise.all([
      this.prisma.expense.count({ where }),
      this.prisma.expense.findMany({
        where,
        orderBy: { incurredAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.expense.aggregate({ where, _sum: { amount: true } }),
    ]);

    return {
      data,
      meta: { total, page, limit, totalPages: Math.ceil(total / limit) },
      totalAmount: agg._sum.amount ?? ZERO, // sum of ALL matching rows, not just this page
    };
  }

  async update(id: string, farmerId: string, dto: UpdateExpenseDto) {
    await this.assertOwner(id, farmerId);
    return this.prisma.expense.update({ where: { id }, data: this.toData(dto) });
  }

  async remove(id: string, farmerId: string) {
    await this.assertOwner(id, farmerId);
    await this.prisma.expense.delete({ where: { id } });
    return { deleted: true };
  }

  // ───────── profit / loss ─────────
  async summary(farmerId: string, q: SummaryQueryDto) {
    const range = this.range(q);

    const expenseWhere: Prisma.ExpenseWhereInput = {
      farmerId,
      ...(range ? { incurredAt: range } : {}),
    };
    const orderWhere: Prisma.OrderWhereInput = {
      sellerId: farmerId,
      type: OrderType.PRODUCE_ORDER,
      status: OrderStatus.DELIVERED,           // only delivered orders count as revenue
      ...(range ? { updatedAt: range } : {}),  // orders have no deliveredAt yet; updatedAt is when it was delivered
    };
    const agrovetOrderWhere: Prisma.OrderWhereInput = {
      buyerId: farmerId,
      type: OrderType.AGROVET_ORDER,
      status: OrderStatus.DELIVERED,
      ...(range ? { updatedAt: range } : {}),
    };

    const [exp, rev, agrovetSpendAgg, byCategory, bySeason] = await Promise.all([
      this.prisma.expense.aggregate({ where: expenseWhere, _sum: { amount: true } }),
      this.prisma.order.aggregate({ where: orderWhere, _sum: { totalAmount: true }, _count: true }),
      this.prisma.order.aggregate({ where: agrovetOrderWhere, _sum: { totalAmount: true } }),
      this.prisma.expense.groupBy({ by: ['category'], where: expenseWhere, _sum: { amount: true } }),
      this.prisma.expense.groupBy({ by: ['season'], where: expenseWhere, _sum: { amount: true } }),
    ]);

    const totalExpenses = exp._sum.amount ?? ZERO;
    const totalRevenue = rev._sum.totalAmount ?? ZERO;
    const agrovetSpend = agrovetSpendAgg._sum.totalAmount ?? ZERO;
    const profit = totalRevenue.sub(totalExpenses).sub(agrovetSpend);

    const toRows = <K extends string>(rows: any[], key: K) =>
      rows
        .map((r) => ({ [key]: r[key], total: r._sum.amount ?? ZERO }) as Record<K, string> & { total: Prisma.Decimal })
        .sort((a, b) => b.total.comparedTo(a.total));

    return {
      period: { from: q.from ?? null, to: q.to ?? null },
      totalRevenue,
      totalExpenses,
      agrovetSpend,
      profit, // negative = loss
      status: profit.gt(0) ? 'PROFIT' : profit.lt(0) ? 'LOSS' : 'BREAK_EVEN',
      profitMarginPercent: totalRevenue.gt(0)
        ? profit.div(totalRevenue).mul(100).toDecimalPlaces(1).toNumber()
        : null,
      deliveredOrders: rev._count,
      expensesByCategory: toRows(byCategory, 'category'),
      expensesBySeason: toRows(bySeason, 'season'),
    };
  }

  // ───────── helpers ─────────
  private async assertOwner(id: string, farmerId: string) {
    const expense = await this.prisma.expense.findUnique({ where: { id }, select: { farmerId: true } });
    if (!expense) throw new NotFoundException('Expense not found');
    if (expense.farmerId !== farmerId) {
      throw new ForbiddenException('You can only modify your own expenses');
    }
  }

  private toData(dto: CreateExpenseDto | UpdateExpenseDto) {
    const { incurredAt, ...rest } = dto;
    return { ...rest, ...(incurredAt ? { incurredAt: new Date(incurredAt) } : {}) };
  }

  private range(q: SummaryQueryDto) {
    if (!q.from && !q.to) return undefined;
    const range: { gte?: Date; lte?: Date } = {};
    if (q.from) range.gte = new Date(q.from);
    if (q.to) {
      const end = new Date(q.to);
      if (q.to.length === 10) end.setUTCHours(23, 59, 59, 999); // date-only = include the whole day
      range.lte = end;
    }
    return range;
  }
}
