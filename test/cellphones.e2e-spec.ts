import { missingId, useE2eApp } from './e2e-app';

describe('Cellphones (e2e)', () => {
  const app = useE2eApp();
  const fields = { number: '11987654321' };

  it('creates and reads an existing user’s cellphone', async () => {
    const token = await app.adminToken();
    const owner = await app.createUser('client');
    const response = await app
      .http()
      .post('/cellphones')
      .auth(token, { type: 'bearer' })
      .send({ ...fields, userId: owner.id })
      .expect(201);
    const { id } = response.body as { id: string };
    const fetched = await app
      .http()
      .get(`/cellphones/${id}`)
      .auth(token, { type: 'bearer' })
      .expect(200);
    expect(fetched.body).toMatchObject({ id, number: fields.number });
  });

  it('returns 404 when the owner does not exist', async () => {
    await app
      .http()
      .post('/cellphones')
      .auth(await app.adminToken(), { type: 'bearer' })
      .send({ ...fields, userId: missingId })
      .expect(404);
  });
});
