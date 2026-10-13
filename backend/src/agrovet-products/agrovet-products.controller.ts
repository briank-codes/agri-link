import { Body, Controller, Delete, Get, Param, Post, Put, Query, UseGuards } from '@nestjs/common';
import { Role } from '@prisma/client';
import { AgrovetProductsService } from './agrovet-products.service';
import { CreateAgrovetProductDto } from './dto/create-agrovet-product.dto';
import { UpdateAgrovetProductDto } from './dto/update-agrovet-product.dto';
import { QueryAgrovetProductsDto } from './dto/query-agrovet-products.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import type { AuthUser } from '../auth/decorators/current-user.decorator';

@Controller('agrovet-products')
@UseGuards(JwtAuthGuard, RolesGuard)
export class AgrovetProductsController {
  constructor(private products: AgrovetProductsService) {}

  @Post()
  @Roles(Role.AGROVET)
  create(@CurrentUser() user: AuthUser, @Body() dto: CreateAgrovetProductDto) {
    return this.products.create(user.id, dto);
  }

  // Marketplace for farmers (any logged-in user)
  @Get()
  findAll(@Query() q: QueryAgrovetProductsDto) {
    return this.products.findAll(q);
  }

  // If you ever add GET ':id', keep this one above it
  @Get('mine')
  @Roles(Role.AGROVET)
  findMine(@CurrentUser() user: AuthUser, @Query() q: QueryAgrovetProductsDto) {
    return this.products.findMine(user.id, q);
  }

  @Put(':id')
  @Roles(Role.AGROVET)
  update(@Param('id') id: string, @CurrentUser() user: AuthUser, @Body() dto: UpdateAgrovetProductDto) {
    return this.products.update(id, user.id, dto);
  }

  @Delete(':id')
  @Roles(Role.AGROVET)
  remove(@Param('id') id: string, @CurrentUser() user: AuthUser) {
    return this.products.remove(id, user.id);
  }
}
