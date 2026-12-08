import { HttpStatus } from '@nestjs/common';
import { PermissionService } from './permissions.service';

describe('PermissionService', () => {
  const repository = {
    findOne: jest.fn(),
    create: jest.fn(),
    save: jest.fn(),
    preload: jest.fn(),
    softDelete: jest.fn(),
    find: jest.fn(),
  };
  const service = new PermissionService(
    repository as unknown as ConstructorParameters<typeof PermissionService>[0],
  );

  beforeEach(() => jest.resetAllMocks());

  const body = { name: 'read:user' };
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

  it('returns an empty list when no permissions exist', async () => {
    repository.find.mockResolvedValue([]);
    await expect(service.findAll()).resolves.toEqual([]);
  });
});
