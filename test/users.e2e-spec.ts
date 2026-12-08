import { password, useE2eApp, userDetails } from './e2e-app';
import { User } from '../src/modules/users/entities/user.entity';

describe('Users (e2e)', () => {
  const app = useE2eApp();

  it('registers a client without exposing credentials', async () => {
    const details = userDetails();
    const response = await app
      .http()
      .post('/users/client')
      .send({ ...details, password })
      .expect(201);

    expect(response.body).toMatchObject({
      email: details.email,
      role: { name: 'client' },
    });
    expect(response.body).not.toHaveProperty('passwordHash');
    const stored = await app
      .database()
      .getRepository(User)
      .findOneByOrFail({ email: details.email });
    expect(stored.id).toBe((response.body as { id: string }).id);
  });

  it('rejects public registration with a supplied role', async () => {
    await app
      .http()
      .post('/users/client')
      .send({ ...userDetails(), password, role: 'admin' })
      .expect(400);
  });

  it('requires authentication to list users', async () => {
    await app.http().get('/users').expect(401);
  });
});
