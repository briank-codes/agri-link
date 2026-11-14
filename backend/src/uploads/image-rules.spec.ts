import { checkImage, MAX_IMAGE_BYTES } from './image-rules';

describe('checkImage', () => {
  it('accepts a PNG', () => {
    const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x00, 0x00, 0x00, 0x00]);
    expect(checkImage(png)).toEqual({ ok: true, type: 'png' });
  });

  it('accepts a JPEG', () => {
    const jpeg = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x00]);
    expect(checkImage(jpeg)).toEqual({ ok: true, type: 'jpeg' });
  });

  it('accepts a WebP', () => {
    const webp = Buffer.concat([Buffer.from('RIFF'), Buffer.alloc(4), Buffer.from('WEBP')]);
    expect(checkImage(webp)).toEqual({ ok: true, type: 'webp' });
  });

  it('rejects a text file', () => {
    expect(checkImage(Buffer.from('hello')).ok).toBe(false);
  });

  it('rejects an empty file', () => {
    expect(checkImage(Buffer.alloc(0)).ok).toBe(false);
  });

  it('rejects a file over the size limit, even with a valid PNG signature', () => {
    const big = Buffer.alloc(MAX_IMAGE_BYTES + 1);
    big[0] = 0x89;
    big[1] = 0x50;
    big[2] = 0x4e;
    big[3] = 0x47;
    expect(checkImage(big).ok).toBe(false);
  });
});
