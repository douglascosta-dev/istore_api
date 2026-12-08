import { Category } from '../src/modules/categories/entities/category.entity';
import { missingId, useE2eApp } from './e2e-app';

describe('Categories (e2e)', () => {
  const app = useE2eApp();

  it('creates a category and reads it publicly', async () => {
    const body = { name: 'Smartphones', enabled: true, order: 1 };
    const response = await app
      .http()
      .post('/categories')
      .auth(await app.adminToken(), { type: 'bearer' })
      .send(body)
      .expect(201);
    const { id } = response.body as { id: string };
    const fetched = await app.http().get(`/categories/${id}`).expect(200);
    expect(fetched.body).toMatchObject({
      id,
      name: body.name,
      enabled: body.enabled,
    });
    const stored = await app
      .database()
      .getRepository(Category)
      .findOneByOrFail({ id });
    expect(stored.order).toBe(body.order);
  });

  it('returns 404 when the linked image does not exist', async () => {
    await app
      .http()
      .post('/categories')
      .auth(await app.adminToken(), { type: 'bearer' })
      .send({
        name: 'Accessories',
        enabled: true,
        order: 2,
        imageId: missingId,
      })
      .expect(404);
  });
});
