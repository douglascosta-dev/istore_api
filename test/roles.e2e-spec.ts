import { missingId, useE2eApp } from './e2e-app';

describe('Roles (e2e)', () => {
  const app = useE2eApp();

  it('creates and reads a role as admin', async () => {
    const token = await app.adminToken();
    const body = { name: 'e2e-editor' };
    const response = await app
      .http()
      .post('/roles')
      .auth(token, { type: 'bearer' })
      .send(body)
      .expect(201);
    const { id } = response.body as { id: string };
    const fetched = await app
      .http()
      .get(`/roles/${id}`)
      .auth(token, { type: 'bearer' })
      .expect(200);

    expect(fetched.body).toMatchObject({ id, ...body });
  });

  it('returns 404 for an unknown role', async () => {
    await app
      .http()
      .get(`/roles/${missingId}`)
      .auth(await app.adminToken(), { type: 'bearer' })
      .expect(404);
  });

  it('rejects requests without a token', async () => {
    await app.http().get('/roles').expect(401);
  });
});
