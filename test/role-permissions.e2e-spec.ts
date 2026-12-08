import { Permission } from '../src/modules/permissions/entities/permission.entity';
import { Role } from '../src/modules/roles/entities/role.entity';
import { missingId, useE2eApp } from './e2e-app';

describe('Role permissions (e2e)', () => {
  const app = useE2eApp();

  it('lets an admin create a link and a developer read it', async () => {
    const role = await app
      .database()
      .getRepository(Role)
      .save({ name: 'e2e-support' });
    const permission = await app
      .database()
      .getRepository(Permission)
      .save({ name: 'read:e2e-support' });
    const adminToken = await app.adminToken();
    const response = await app
      .http()
      .post('/role-permissions')
      .auth(adminToken, { type: 'bearer' })
      .send({ roleId: role.id, permissionId: permission.id })
      .expect(201);
    const { id } = response.body as { id: string };

    const devToken = await app.tokenForRole('dev');
    const fetched = await app
      .http()
      .get(`/role-permissions/${id}`)
      .auth(devToken, { type: 'bearer' })
      .expect(200);
    expect(fetched.body).toMatchObject({
      id,
      role: { id: role.id },
      permission: { id: permission.id },
    });
  });

  it('returns 404 when the role or permission is missing', async () => {
    await app
      .http()
      .post('/role-permissions')
      .auth(await app.adminToken(), { type: 'bearer' })
      .send({ roleId: missingId, permissionId: missingId })
      .expect(404);
  });

  it('requires a token to read permission assignments', async () => {
    await app.http().get('/role-permissions').expect(401);
  });

  it('denies a developer writes to permission assignments', async () => {
    const token = await app.tokenForRole('dev');
    const body = { roleId: missingId, permissionId: missingId };

    await app
      .http()
      .post('/role-permissions')
      .auth(token, { type: 'bearer' })
      .send(body)
      .expect(401);
    await app
      .http()
      .patch(`/role-permissions/${missingId}`)
      .auth(token, { type: 'bearer' })
      .send(body)
      .expect(401);
    await app
      .http()
      .delete(`/role-permissions/${missingId}`)
      .auth(token, { type: 'bearer' })
      .expect(401);
  });
});
