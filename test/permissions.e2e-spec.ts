import { missingId, useE2eApp } from './e2e-app';

describe('Permissions (e2e)', () => {
  const app = useE2eApp();

  it('creates and reads a permission as admin', async () => {
    const token = await app.adminToken();
    const body = { name: 'read:e2e-reports' };
    const response = await app
      .http()
      .post('/permissions')
      .auth(token, { type: 'bearer' })
      .send(body)
      .expect(201);
    const { id } = response.body as { id: string };
    const fetched = await app
      .http()
      .get(`/permissions/${id}`)
      .auth(token, { type: 'bearer' })
      .expect(200);

    expect(fetched.body).toMatchObject({ id, ...body });
  });

  it('returns 404 for an unknown permission', async () => {
    await app
      .http()
      .get(`/permissions/${missingId}`)
      .auth(await app.adminToken(), { type: 'bearer' })
      .expect(404);
  });

  it('rejects requests without a token', async () => {
    await app.http().get('/permissions').expect(401);
  });
});
