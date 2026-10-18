import { Body, Controller, Get, Param, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { Role } from '@prisma/client';
import { OrdersService } from './orders.service';
import { CreateOrderDto } from './dto/create-order.dto';
import { CreateAgrovetOrderDto } from './dto/create-agrovet-order.dto';
import { UpdateOrderStatusDto } from './dto/update-order-status.dto';
import { QueryOrdersDto } from './dto/query-orders.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import type { AuthUser } from '../auth/decorators/current-user.decorator';

@Controller('orders')
@UseGuards(JwtAuthGuard, RolesGuard)
export class OrdersController {
  constructor(private orders: OrdersService) {}

  @Post()
  @Roles(Role.BUYER)
  create(@CurrentUser() user: AuthUser, @Body() dto: CreateOrderDto) {
    return this.orders.create(user.id, dto);
  }

  @Post('agrovet')
  @Roles(Role.FARMER)
  createAgrovetOrder(@CurrentUser() user: AuthUser, @Body() dto: CreateAgrovetOrderDto) {
    return this.orders.createAgrovetOrder(user.id, dto);
  }

  @Get('placed')
  placed(@CurrentUser() user: AuthUser, @Query() q: QueryOrdersDto) {
    return this.orders.findForBuyer(user.id, q);
  }

  @Get('received')
  received(@CurrentUser() user: AuthUser, @Query() q: QueryOrdersDto) {
    return this.orders.findForSeller(user.id, q);
  }

  // Orders received by this farmer
  @Get('farmer')
  @Roles(Role.FARMER)
  forFarmer(@CurrentUser() user: AuthUser, @Query() q: QueryOrdersDto) {
    return this.orders.findForSeller(user.id, q);
  }

  // Orders placed by this buyer
  @Get('buyer')
  @Roles(Role.BUYER)
  forBuyer(@CurrentUser() user: AuthUser, @Query() q: QueryOrdersDto) {
    return this.orders.findForBuyer(user.id, q);
  }

  @Get(':id')
  findOne(@Param('id') id: string, @CurrentUser() user: AuthUser) {
    return this.orders.findOne(id, user);
  }

  // Who can move to which status is enforced in the service
  @Patch(':id/status')
  updateStatus(
    @Param('id') id: string,
    @CurrentUser() user: AuthUser,
    @Body() dto: UpdateOrderStatusDto,
  ) {
    return this.orders.updateStatus(id, user, dto.status);
  }
}
