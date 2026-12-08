import { missingId, useE2eApp } from './e2e-app';

describe('Address (e2e)', () => {
  const app = useE2eApp();
  const fields = {
    zipcode: '01310100',
    street: 'Avenida Paulista',
    number: 1000,
    neighborhood: 'Bela Vista',
    city: 'São Paulo',
    state: 'SP',
    default: true,
  };

  it('creates and reads an existing user’s address', async () => {
    const token = await app.adminToken();
    const owner = await app.createUser('client');
    const response = await app
      .http()
      .post('/address')
      .auth(token, { type: 'bearer' })
      .send({ ...fields, userId: owner.id })
      .expect(201);
    const { id } = response.body as { id: string };
    const fetched = await app
      .http()
      .get(`/address/${id}`)
      .auth(token, { type: 'bearer' })
      .expect(200);
    expect(fetched.body).toMatchObject({ id, number: fields.number });
  });

  it('returns 404 when the owner does not exist', async () => {
    await app
      .http()
      .post('/address')
      .auth(await app.adminToken(), { type: 'bearer' })
      .send({ ...fields, userId: missingId })
      .expect(404);
  });
});
