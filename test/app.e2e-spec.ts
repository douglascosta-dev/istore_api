import { useE2eApp } from './e2e-app';

describe('App (e2e)', () => {
  const app = useE2eApp();

  it('returns 404 for an unregistered route', async () => {
    await app.http().get('/').expect(404);
  });
});
