import { Injectable } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

@Injectable()
export class ImageStorageService {
  private readonly dir = process.env.UPLOAD_DIR ?? join(process.cwd(), 'uploads-data');

  async save(buffer: Buffer, ext: string): Promise<{ filename: string; url: string }> {
    if (!/^[a-z0-9]{3,4}$/.test(ext)) {
      throw new Error('Invalid file extension');
    }
    await mkdir(this.dir, { recursive: true });
    const filename = `${randomUUID()}.${ext}`;
    await writeFile(join(this.dir, filename), buffer);
    return { filename, url: `/files/${filename}` };
  }
}
