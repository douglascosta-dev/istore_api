import { Permission } from '../src/modules/permissions/entities/permission.entity';
import { Role } from '../src/modules/roles/entities/role.entity';
import { missingId, useE2eApp } from './e2e-app';

describe('Role permissions (e2e)', () => {
  const app = useE2eApp();

  it('creates and reads the link between a role and a permission', async () => {
    const role = await app
      .database()
      .getRepository(Role)
      .save({ name: 'e2e-support' });
    const permission = await app
      .database()
      .getRepository(Permission)
      .save({ name: 'read:e2e-support' });
    const response = await app
      .http()
      .post('/role-permissions')
      .send({ roleId: role.id, permissionId: permission.id })
      .expect(201);
    const { id } = response.body as { id: string };

    const fetched = await app.http().get(`/role-permissions/${id}`).expect(200);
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
      .send({ roleId: missingId, permissionId: missingId })
      .expect(404);
  });
});
