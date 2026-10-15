import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { PrismaModule } from './prisma/prisma.module';
import { AuthModule } from './auth/auth.module';
import { ProduceModule } from './produce/produce.module';
import { OrdersModule } from './orders/orders.module';
import { NotificationsModule } from './notifications/notifications.module';
import { ExpensesModule } from './expenses/expenses.module';
import { AgrovetProductsModule } from './agrovet-products/agrovet-products.module';
import { AdminModule } from './admin/admin.module';
import { AppController } from './app.controller';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    PrismaModule,
    AuthModule,
    ProduceModule,
    OrdersModule,
    NotificationsModule,
    ExpensesModule,
    AgrovetProductsModule,
    AdminModule,
  ],
  controllers: [AppController],
})
export class AppModule {}