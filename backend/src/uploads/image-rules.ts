export const MAX_IMAGE_BYTES = 5 * 1024 * 1024; // 5 MB

export type ImageCheck =
  | { ok: true; type: 'png' | 'jpeg' | 'webp' }
  | { ok: false; reason: string };

export function checkImage(file: Buffer): ImageCheck {
  if (file.length === 0) {
    return { ok: false, reason: 'The file is empty' };
  }
  if (file.length > MAX_IMAGE_BYTES) {
    return { ok: false, reason: 'The file is larger than 5 MB' };
  }

  // PNG starts with 89 50 4E 47
  if (file.length >= 4 && file[0] === 0x89 && file[1] === 0x50 && file[2] === 0x4e && file[3] === 0x47) {
    return { ok: true, type: 'png' };
  }
  // JPEG starts with FF D8 FF
  if (file.length >= 3 && file[0] === 0xff && file[1] === 0xd8 && file[2] === 0xff) {
    return { ok: true, type: 'jpeg' };
  }
  // WebP: the letters "RIFF", 4 size bytes, then the letters "WEBP"
  if (file.length >= 12 && file.toString('ascii', 0, 4) === 'RIFF' && file.toString('ascii', 8, 12) === 'WEBP') {
    return { ok: true, type: 'webp' };
  }

  return { ok: false, reason: 'Only PNG, JPEG or WebP images are allowed' };
}
