import { HttpStatus } from '@nestjs/common';
import { RolePermissionService } from './role-permission.service';

describe('RolePermissionService', () => {
  const repository = { findOne: jest.fn(), create: jest.fn(), save: jest.fn() };
  const roles = { findOne: jest.fn() };
  const permissions = { findOne: jest.fn() };
  const service = new RolePermissionService(
    repository as unknown as ConstructorParameters<
      typeof RolePermissionService
    >[0],
    roles as unknown as ConstructorParameters<typeof RolePermissionService>[1],
    permissions as unknown as ConstructorParameters<
      typeof RolePermissionService
    >[2],
  );

  beforeEach(() => jest.resetAllMocks());

  const role = { id: 'role-id', name: 'client' };
  const permission = { id: 'permission-id', name: 'read:user' };
  const body = { roleId: role.id, permissionId: permission.id };
  const assignment = { id: 'assignment-id', role, permission };

  it('assigns an existing permission to an existing role', async () => {
    roles.findOne.mockResolvedValue(role);
    permissions.findOne.mockResolvedValue(permission);
    repository.create.mockReturnValue(assignment);
    repository.save.mockResolvedValue(assignment);

    await expect(service.createOne(body)).resolves.toBe(assignment);
    expect(roles.findOne).toHaveBeenCalledWith({ where: { id: role.id } });
    expect(permissions.findOne).toHaveBeenCalledWith({
      where: { id: permission.id },
    });
    expect(repository.create).toHaveBeenCalledWith({ role, permission });
    expect(repository.save).toHaveBeenCalledWith(assignment);
  });

  it.each([
    [null, permission],
    [role, null],
  ])(
    'rejects assignments with a missing role or permission (%j, %j)',
    async (foundRole, foundPermission) => {
      roles.findOne.mockResolvedValue(foundRole);
      permissions.findOne.mockResolvedValue(foundPermission);

      await expect(service.createOne(body)).rejects.toMatchObject({
        status: HttpStatus.NOT_FOUND,
      });
      expect(repository.save).not.toHaveBeenCalled();
    },
  );

  it.each([
    [assignment, true],
    [null, false],
  ])(
    'reports whether the requested assignment exists (%j)',
    async (foundAssignment, allowed) => {
      repository.findOne.mockResolvedValue(foundAssignment);
      await expect(
        service.hasPermission(role.name, permission.name),
      ).resolves.toBe(allowed);
      expect(repository.findOne).toHaveBeenCalledWith(
        expect.objectContaining({
          where: {
            role: { name: role.name },
            permission: { name: permission.name },
          },
        }),
      );
    },
  );
});
