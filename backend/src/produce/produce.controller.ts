import {
  Body, Controller, Delete, Get, Param, Post, Put, Query, UseGuards,
} from '@nestjs/common';
import { Role } from '@prisma/client';
import { ProduceService } from './produce.service';
import { CreateProduceDto } from './dto/create-produce.dto';
import { UpdateProduceDto } from './dto/update-produce.dto';
import { QueryProduceDto } from './dto/query-produce.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import type { AuthUser } from '../auth/decorators/current-user.decorator';

@Controller('produce')
@UseGuards(JwtAuthGuard, RolesGuard)
export class ProduceController {
  constructor(private produce: ProduceService) {}

  @Post()
  @Roles(Role.FARMER)
  create(@CurrentUser() user: AuthUser, @Body() dto: CreateProduceDto) {
    return this.produce.create(user.id, dto);
  }

  // Marketplace (any logged-in user)
  @Get()
  findAll(@Query() q: QueryProduceDto) {
    return this.produce.findAll(q);
  }

  @Get('my-produce')
  @Roles(Role.FARMER)
  findMine(@CurrentUser() user: AuthUser, @Query() q: QueryProduceDto) {
    return this.produce.findMine(user.id, q);
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.produce.findOne(id);
  }

  @Put(':id')
  @Roles(Role.FARMER)
  update(@Param('id') id: string, @CurrentUser() user: AuthUser, @Body() dto: UpdateProduceDto) {
    return this.produce.update(id, user.id, dto);
  }

  @Delete(':id')
  @Roles(Role.FARMER)
  remove(@Param('id') id: string, @CurrentUser() user: AuthUser) {
    return this.produce.remove(id, user.id);
  }
}
