import { HttpStatus } from '@nestjs/common';
import { ImageType } from './enum/image-type.enum';
import { ImageService } from './images.service';

describe('ImageService', () => {
  const repository = {
    create: jest.fn(),
    save: jest.fn(),
    findOne: jest.fn(),
    remove: jest.fn(),
  };
  const service = new ImageService(
    repository as unknown as ConstructorParameters<typeof ImageService>[0],
  );

  beforeEach(() => jest.resetAllMocks());

  const type = ImageType.CATEGORY;
  const file = {
    mimetype: 'image/png',
    originalname: 'photo.png',
    filename: 'stored.png',
    path: 'uploads/stored.png',
    size: 128,
  } as Express.Multer.File;
  const metadata = {
    type,
    mimeType: file.mimetype,
    originalName: file.originalname,
    serverName: file.filename,
    path: file.path,
    size: file.size,
  };
  const image = { id: 'image-id', ...metadata };

  it('persists upload metadata', async () => {
    repository.create.mockReturnValue(metadata);
    repository.save.mockResolvedValue(image);

    await expect(service.upload(file, type)).resolves.toBe(image);
    expect(repository.create).toHaveBeenCalledWith(metadata);
    expect(repository.save).toHaveBeenCalledWith(metadata);
  });

  it('persists all images in a batch', async () => {
    const secondFile = {
      ...file,
      filename: 'second.png',
      path: 'uploads/second.png',
    };
    const secondMetadata = {
      ...metadata,
      serverName: secondFile.filename,
      path: secondFile.path,
    };
    const batch = [metadata, secondMetadata];
    repository.create
      .mockReturnValueOnce(metadata)
      .mockReturnValueOnce(secondMetadata);
    repository.save.mockResolvedValue(batch);

    await expect(service.uploadBatch([file, secondFile], type)).resolves.toBe(
      batch,
    );
    expect(repository.create).toHaveBeenNthCalledWith(1, metadata);
    expect(repository.create).toHaveBeenNthCalledWith(2, secondMetadata);
    expect(repository.save).toHaveBeenCalledWith(batch);
  });

  it('rejects an empty upload batch', async () => {
    await expect(service.uploadBatch([], type)).rejects.toMatchObject({
      status: HttpStatus.BAD_REQUEST,
    });
    expect(repository.save).not.toHaveBeenCalled();
  });

  it('removes an existing image', async () => {
    repository.findOne.mockResolvedValue(image);
    await service.delete(image.id);
    expect(repository.remove).toHaveBeenCalledWith(image);
  });

  it('rejects deletion of a missing image', async () => {
    repository.findOne.mockResolvedValue(null);
    await expect(service.delete(image.id)).rejects.toMatchObject({
      status: HttpStatus.NOT_FOUND,
    });
    expect(repository.remove).not.toHaveBeenCalled();
  });
});
