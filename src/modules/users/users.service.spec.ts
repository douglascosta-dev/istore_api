import { HttpStatus } from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import { UserService } from './users.service';

jest.mock('bcrypt');
const hash = jest.mocked<(value: string, rounds: number) => Promise<string>>(
  bcrypt.hash,
);

describe('UserService', () => {
  const repository = {
    create: jest.fn(),
    save: jest.fn(),
    preload: jest.fn(),
    findOne: jest.fn(),
    remove: jest.fn(),
  };
  const roles = { findOne: jest.fn() };
  const service = new UserService(
    repository as unknown as ConstructorParameters<typeof UserService>[0],
    roles as unknown as ConstructorParameters<typeof UserService>[1],
  );

  beforeEach(() => jest.resetAllMocks());

  const role = { id: 'role-id', name: 'client' };
  const body = {
    firstName: 'Maria',
    lastName: 'Silva',
    email: 'maria@example.test',
    cpf: '12345678901',
    password: 'example-password',
    roleId: role.id,
    cellphones: [],
    address: [],
  };
  const record = { id: 'user-id', email: body.email, role };

  it('creates a user with a password hash and the assigned role', async () => {
    hash.mockResolvedValue('password-hash');
    roles.findOne.mockResolvedValue(role);
    repository.create.mockReturnValue(record);
    repository.save.mockResolvedValue(record);

    await expect(service.createOne(body)).resolves.toBe(record);
    expect(hash).toHaveBeenCalledWith(body.password, 10);
    expect(roles.findOne).toHaveBeenCalledWith({ where: { id: body.roleId } });
    expect(repository.create).toHaveBeenCalledWith(
      expect.objectContaining({
        email: body.email,
        passwordHash: 'password-hash',
        role,
      }),
    );
    expect(
      (repository.create.mock.calls[0] as [unknown])[0],
    ).not.toHaveProperty('password');
    expect(repository.save).toHaveBeenCalledWith(record);
  });

  it('rejects an unknown role when creating a user', async () => {
    hash.mockResolvedValue('password-hash');
    roles.findOne.mockResolvedValue(null);

    await expect(service.createOne(body)).rejects.toMatchObject({
      status: HttpStatus.BAD_REQUEST,
    });
    expect(repository.save).not.toHaveBeenCalled();
  });

  it('uses the client role for public registration', async () => {
    hash.mockResolvedValue('password-hash');
    roles.findOne.mockResolvedValue(role);
    repository.create.mockReturnValue(record);
    repository.save.mockResolvedValue(record);

    await expect(service.createClient(body)).resolves.toBe(record);
    expect(roles.findOne).toHaveBeenCalledWith({ where: { name: 'client' } });
    expect(repository.create).toHaveBeenCalledWith(
      expect.objectContaining({ role, passwordHash: 'password-hash' }),
    );
    expect(repository.save).toHaveBeenCalledWith(record);
  });

  it('rejects a client with no password', async () => {
    roles.findOne.mockResolvedValue(role);

    await expect(
      service.createClient({ ...body, password: '' }),
    ).rejects.toMatchObject({ status: HttpStatus.BAD_REQUEST });
    expect(hash).not.toHaveBeenCalled();
    expect(repository.save).not.toHaveBeenCalled();
  });

  it('saves an updated user', async () => {
    repository.preload.mockResolvedValue(record);
    repository.save.mockResolvedValue(record);

    await expect(
      service.updateOne(record.id, { firstName: 'Ana' }),
    ).resolves.toBe(record);
    expect(repository.preload).toHaveBeenCalledWith(
      expect.objectContaining({ id: record.id, firstName: 'Ana' }),
    );
    expect(repository.save).toHaveBeenCalledWith(record);
  });

  it('rejects updating an unknown user', async () => {
    repository.preload.mockResolvedValue(undefined);

    await expect(service.updateOne(record.id, {})).rejects.toMatchObject({
      status: HttpStatus.NOT_FOUND,
    });
    expect(repository.save).not.toHaveBeenCalled();
  });

  it('removes an existing user with related records loaded', async () => {
    repository.findOne.mockResolvedValue(record);

    await service.deleteOne(record.id);
    expect(repository.findOne).toHaveBeenCalledWith({
      where: { id: record.id },
      relations: ['cellphones', 'address'],
    });
    expect(repository.remove).toHaveBeenCalledWith(record);
  });

  it('rejects deleting an unknown user', async () => {
    repository.findOne.mockResolvedValue(null);

    await expect(service.deleteOne(record.id)).rejects.toMatchObject({
      status: HttpStatus.NOT_FOUND,
    });
    expect(repository.remove).not.toHaveBeenCalled();
  });
});
