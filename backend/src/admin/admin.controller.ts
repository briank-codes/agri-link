import { Body, Controller, Get, Param, Patch, Query, UseGuards } from '@nestjs/common';
import { Role } from '@prisma/client';
import { AdminService } from './admin.service';
import { AdminOrdersQueryDto, AdminUsersQueryDto, SetFlagDto } from './dto/admin-query.dto';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import type { AuthUser } from '../auth/decorators/current-user.decorator';
import { Roles } from '../auth/decorators/roles.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
@Controller('admin')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(Role.ADMIN)
export class AdminController {
  constructor(private admin: AdminService) {}

  @Get('users')
  listUsers(@Query() q: AdminUsersQueryDto) {
    return this.admin.listUsers(q);
  }

    @Patch('users/:id/verify')
  setVerified(@Param('id') id: string, @CurrentUser() user: AuthUser, @Body() dto: SetFlagDto) {
    return this.admin.setUserFlag(id, 'isVerified', dto.value, user.id);
  }

  @Patch('users/:id/active')
  setActive(@Param('id') id: string, @CurrentUser() user: AuthUser, @Body() dto: SetFlagDto) {
    return this.admin.setUserFlag(id, 'isActive', dto.value, user.id);
  }
  
  @Get('orders')
  listOrders(@Query() q: AdminOrdersQueryDto) {
    return this.admin.listOrders(q);
  }
}
