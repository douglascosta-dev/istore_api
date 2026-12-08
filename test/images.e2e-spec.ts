import { Image } from '../src/modules/images/entities/image.entity';
import { ImageType } from '../src/modules/images/enum/image-type.enum';
import { missingId, useE2eApp } from './e2e-app';

describe('Images (e2e)', () => {
  const app = useE2eApp();

  it('returns public metadata for a stored image', async () => {
    const image = await app.database().getRepository(Image).save({
      type: ImageType.CATEGORY,
      mimeType: 'image/png',
      originalName: 'category.png',
      serverName: 'stored-category.png',
      path: 'uploads/category/stored-category.png',
      size: 128,
    });

    const response = await app.http().get(`/images/${image.id}`).expect(200);
    expect(response.body).toMatchObject({ id: image.id, type: image.type });
  });

  it('returns 404 for an unknown image', async () => {
    await app.http().get(`/images/${missingId}`).expect(404);
  });

  it('rejects a non-image upload', async () => {
    await app
      .http()
      .post('/images/upload/CATEGORY')
      .auth(await app.adminToken(), { type: 'bearer' })
      .attach('file', Buffer.from('test'), {
        filename: 'example.txt',
        contentType: 'text/plain',
      })
      .expect(400);
  });
});
