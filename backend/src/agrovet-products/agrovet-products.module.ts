import { Module } from '@nestjs/common';
import { AgrovetProductsController } from './agrovet-products.controller';
import { AgrovetProductsService } from './agrovet-products.service';

@Module({
  controllers: [AgrovetProductsController],
  providers: [AgrovetProductsService],
  exports: [AgrovetProductsService],
})
export class AgrovetProductsModule {}
