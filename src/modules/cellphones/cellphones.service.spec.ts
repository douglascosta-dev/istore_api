import { HttpStatus } from '@nestjs/common';
import { CellphoneService } from './cellphones.service';

describe('CellphoneService', () => {
  const repository = {
    findOne: jest.fn(),
    create: jest.fn(),
    save: jest.fn(),
    preload: jest.fn(),
    delete: jest.fn(),
  };
  const users = { findOne: jest.fn() };
  const service = new CellphoneService(
    repository as unknown as ConstructorParameters<typeof CellphoneService>[0],
    users as unknown as ConstructorParameters<typeof CellphoneService>[1],
  );

  beforeEach(() => jest.resetAllMocks());

  const user = { id: 'user-id' };
  const body = { userId: 'user-id', number: '11987654321' };
  const record = { id: 'cellphone-id', ...body, user };

  it('creates a cellphone for an existing user', async () => {
    users.findOne.mockResolvedValue(user);
    repository.create.mockReturnValue(record);
    repository.save.mockResolvedValue(record);

    await expect(service.createOne(body)).resolves.toBe(record);
    expect(users.findOne).toHaveBeenCalledWith({ where: { id: body.userId } });
    expect(repository.create).toHaveBeenCalledWith({ ...body, user });
    expect(repository.save).toHaveBeenCalledWith(record);
  });

  it('rejects creation when the user is missing', async () => {
    users.findOne.mockResolvedValue(null);

    await expect(service.createOne(body)).rejects.toMatchObject({
      status: HttpStatus.NOT_FOUND,
    });
    expect(repository.save).not.toHaveBeenCalled();
  });

  it('returns the requested cellphone with its owner', async () => {
    repository.findOne.mockResolvedValue(record);

    await expect(service.findOne(record.id)).resolves.toBe(record);
    expect(repository.findOne).toHaveBeenCalledWith({
      where: { id: record.id },
      relations: ['user'],
    });
  });

  it('saves the preloaded cellphone on update', async () => {
    repository.findOne.mockResolvedValue(record);
    repository.preload.mockResolvedValue(record);
    repository.save.mockResolvedValue(record);

    await expect(
      service.updateOne(record.id, { number: body.number }),
    ).resolves.toBe(record);
    expect(repository.preload).toHaveBeenCalledWith({
      id: record.id,
      number: body.number,
    });
    expect(repository.save).toHaveBeenCalledWith(record);
  });

  it('deletes an existing cellphone', async () => {
    repository.findOne.mockResolvedValue(record);

    await service.deleteOne(record.id);
    expect(repository.delete).toHaveBeenCalledWith(record);
  });

  it('rejects deletion when the cellphone is missing', async () => {
    repository.findOne.mockResolvedValue(null);

    await expect(service.deleteOne(record.id)).rejects.toMatchObject({
      status: HttpStatus.NOT_FOUND,
    });
    expect(repository.delete).not.toHaveBeenCalled();
  });
});
