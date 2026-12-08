import { password, useE2eApp } from './e2e-app';
import { TokenResponse } from '../src/modules/auth/dtos/token.response';

describe('Auth (e2e)', () => {
  const app = useE2eApp();

  it('logs in and accepts the issued refresh token', async () => {
    const user = await app.createUser();
    const log = jest.spyOn(console, 'log').mockImplementation(() => undefined);

    try {
      const login = await app
        .http()
        .post('/auth/login')
        .send({ email: user.email, password })
        .expect(201);
      const { accessToken, refreshToken } = login.body as TokenResponse;
      expect(typeof accessToken).toBe('string');
      expect(typeof refreshToken).toBe('string');

      const refreshed = await app
        .http()
        .post('/auth/refresh-token')
        .auth(accessToken, { type: 'bearer' })
        .send({ refreshToken })
        .expect(201);
      expect(refreshed.body).toEqual({
        accessToken: expect.any(String) as string,
        refreshToken: expect.any(String) as string,
      });
    } finally {
      log.mockRestore();
    }
  });

  it('rejects an incorrect password', async () => {
    const user = await app.createUser();
    await app
      .http()
      .post('/auth/login')
      .send({ email: user.email, password: 'incorrect' })
      .expect(401);
  });

  it('rejects refresh without a bearer token', async () => {
    await app
      .http()
      .post('/auth/refresh-token')
      .send({ refreshToken: 'invalid' })
      .expect(401);
  });
});
