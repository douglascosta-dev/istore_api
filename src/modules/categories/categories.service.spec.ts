import { HttpStatus } from '@nestjs/common';
import { ImageType } from '../images/enum/image-type.enum';
import { CategoryService } from './categories.service';

describe('CategoryService', () => {
  const repository = {
    create: jest.fn(),
    save: jest.fn(),
    preload: jest.fn(),
    softDelete: jest.fn(),
  };
  const images = { findOne: jest.fn() };
  const service = new CategoryService(
    repository as unknown as ConstructorParameters<typeof CategoryService>[0],
    images as unknown as ConstructorParameters<typeof CategoryService>[1],
  );

  beforeEach(() => jest.resetAllMocks());

  const body = {
    name: 'Smartphones',
    enabled: true,
    order: 1,
    imageId: 'image-id',
  };
  const image = { id: body.imageId, type: ImageType.CATEGORY };

  it('creates a category linked to a category image', async () => {
    const category = { id: 'category-id', ...body, image };
    images.findOne.mockResolvedValue(image);
    repository.create.mockReturnValue(category);
    repository.save.mockResolvedValue(category);

    await expect(service.createOne(body)).resolves.toBe(category);
    expect(images.findOne).toHaveBeenCalledWith({
      where: { id: body.imageId },
    });
    expect(repository.create).toHaveBeenCalledWith({ ...body, image });
    expect(repository.save).toHaveBeenCalledWith(category);
  });

  it.each([
    [null, HttpStatus.NOT_FOUND],
    [{ id: body.imageId, type: ImageType.PRODUCT }, HttpStatus.BAD_REQUEST],
  ])(
    'rejects an invalid image association (%j)',
    async (invalidImage, status) => {
      images.findOne.mockResolvedValue(invalidImage);

      await expect(service.createOne(body)).rejects.toMatchObject({ status });
      expect(repository.save).not.toHaveBeenCalled();
    },
  );

  it('updates the image linked to a category', async () => {
    const category = { id: 'category-id', image };
    images.findOne.mockResolvedValue(image);
    repository.preload.mockResolvedValue(category);
    repository.save.mockResolvedValue(category);

    await expect(
      service.updateOne(category.id, { imageId: body.imageId }),
    ).resolves.toBe(category);
    expect(repository.preload).toHaveBeenCalledWith({
      ...category,
      imageId: body.imageId,
    });
  });

  it('rejects an update for a missing category', async () => {
    repository.preload.mockResolvedValue(undefined);

    await expect(
      service.updateOne('missing-id', { name: body.name }),
    ).rejects.toMatchObject({ status: HttpStatus.NOT_FOUND });
    expect(repository.save).not.toHaveBeenCalled();
  });

  it('soft deletes the category', async () => {
    await service.deleteOne('category-id');
    expect(repository.softDelete).toHaveBeenCalledWith('category-id');
  });
});
