import { HttpStatus } from '@nestjs/common';
import { RoleService } from './roles.service';

describe('RoleService', () => {
  const repository = {
    findOne: jest.fn(),
    create: jest.fn(),
    save: jest.fn(),
    preload: jest.fn(),
    softDelete: jest.fn(),
  };
  const users = { findOne: jest.fn() };
  const service = new RoleService(
    repository as unknown as ConstructorParameters<typeof RoleService>[0],
    users as unknown as ConstructorParameters<typeof RoleService>[1],
  );

  beforeEach(() => jest.resetAllMocks());

  const body = { name: 'client' };
  const record = { id: 'record-id', ...body };

  it('returns the requested record', async () => {
    repository.findOne.mockResolvedValue(record);
    await expect(service.findOne(record.id)).resolves.toBe(record);
    expect(repository.findOne).toHaveBeenCalledWith({
      where: { id: record.id },
    });
  });

  it('rejects a missing record', async () => {
    repository.findOne.mockResolvedValue(null);
    await expect(service.findOne(record.id)).rejects.toMatchObject({
      status: HttpStatus.NOT_FOUND,
    });
  });

  it('creates and saves a record', async () => {
    repository.create.mockReturnValue(record);
    repository.save.mockResolvedValue(record);
    await expect(service.createOne(body)).resolves.toBe(record);
    expect(repository.create).toHaveBeenCalledWith(body);
    expect(repository.save).toHaveBeenCalledWith(record);
  });

  it('saves the preloaded record on update', async () => {
    repository.preload.mockResolvedValue(record);
    repository.save.mockResolvedValue(record);
    await expect(service.updateOne(record.id, body)).resolves.toBe(record);
    expect(repository.preload).toHaveBeenCalledWith(record);
    expect(repository.save).toHaveBeenCalledWith(record);
  });

  it('rejects an update for a missing record', async () => {
    repository.preload.mockResolvedValue(undefined);
    await expect(service.updateOne(record.id, body)).rejects.toMatchObject({
      status: HttpStatus.NOT_FOUND,
    });
    expect(repository.save).not.toHaveBeenCalled();
  });

  it('delegates deletion to the repository', async () => {
    await service.deleteOne(record.id);
    expect(repository.softDelete).toHaveBeenCalledWith(record.id);
  });
});
