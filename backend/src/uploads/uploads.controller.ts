import {
  BadRequestException, Controller, Post, UploadedFile, UseGuards, UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { Role } from '@prisma/client';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { checkImage, MAX_IMAGE_BYTES } from './image-rules';
import { ImageStorageService } from './image-storage.service';

@Controller('uploads')
@UseGuards(JwtAuthGuard, RolesGuard)
export class UploadsController {
  constructor(private readonly storage: ImageStorageService) {}

  @Post('image')
  @Roles(Role.FARMER, Role.AGROVET)
  @UseInterceptors(FileInterceptor('file', { limits: { fileSize: MAX_IMAGE_BYTES } }))
  async uploadImage(@UploadedFile() file: Express.Multer.File | undefined) {
    if (!file) {
      throw new BadRequestException('Send an image in the "file" field');
    }
    const result = checkImage(file.buffer);
    if (!result.ok) {
      throw new BadRequestException(result.reason);
    }
    const ext = result.type === 'jpeg' ? 'jpg' : result.type;
    const saved = await this.storage.save(file.buffer, ext);
    return { type: result.type, size: file.size, url: saved.url };
  }
}
