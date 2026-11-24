import { Module } from '@nestjs/common';
import { UploadsController } from './uploads.controller';
import { ImageStorageService } from './image-storage.service';

@Module({
  controllers: [UploadsController],
  providers: [ImageStorageService],
})
export class UploadsModule {}
