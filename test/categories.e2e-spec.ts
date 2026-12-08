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

  it('returns the second page and metadata for the filtered categories', async () => {
    const name = 'E2E pagination';
    const matching = Array.from({ length: 65 }, (_, index) => ({
      name: `${name} ${index + 1}`,
      enabled: true,
      order: index + 1,
    }));
    await app.database().getRepository(Category).insert([
      ...matching,
      { name: 'Unrelated category', enabled: true, order: 1 },
    ]);

    const response = await app
      .http()
      .get('/categories')
      .query({ name, page: 2, limit: 30 })
      .expect(200);

    const { data, meta } = response.body as {
      data: { name: string }[];
      meta: unknown;
    };
    expect(data.map((category) => category.name)).toEqual(
      matching.slice(30, 60).map((category) => category.name),
    );
    expect(meta).toEqual({
      total: 65,
      page: 2,
      limit: 30,
      totalPages: 3,
      hasPreviousPage: true,
      hasNextPage: true,
    });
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
