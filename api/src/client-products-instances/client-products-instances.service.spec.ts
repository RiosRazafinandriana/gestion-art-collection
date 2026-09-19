import { ConflictException, NotFoundException } from '@nestjs/common';
import { Role } from '../common/auth/role.enum';
import { ClientsProductsInstancesRepository } from './client-products-instances.repository';
import { ClientProductInstanceImagesStorage } from './client-product-instance-images.storage';
import { ClientsProductsInstancesService } from './client-products-instances.service';
import { InstancesStatus } from './domain/instances.domain';

const INSTANCE_ID = '550e8400-e29b-41d4-a716-446655440000';
const CLIENT_ID = '64c9dc80-4dd5-48fe-b9c0-f60fc3197d19';
const NOW = '2026-09-19T10:15:30.000Z';

function createService() {
  const instancesRepository = {
    findById: jest.fn(),
    archiveOwnedActiveInstance: jest.fn(),
    findOwnedImage: jest.fn(),
    updateCustomName: jest.fn(),
    updateStatus: jest.fn(),
  };
  const imagesStorage = {
    upload: jest.fn(),
    remove: jest.fn(),
  };
  const service = new ClientsProductsInstancesService(
    {} as never,
    instancesRepository as unknown as ClientsProductsInstancesRepository,
    imagesStorage as unknown as ClientProductInstanceImagesStorage,
  );

  return { service, instancesRepository, imagesStorage };
}

describe('ClientsProductsInstancesService', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    jest.setSystemTime(new Date(NOW));
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  describe('archiveClientCollectionInstance', () => {
    it('archives an owned active instance without changing its order status', async () => {
      const { service, instancesRepository } = createService();
      instancesRepository.findById.mockResolvedValue({
        status: InstancesStatus.ACTIVE,
        archived_at: null,
      });
      instancesRepository.archiveOwnedActiveInstance.mockResolvedValue(true);

      await expect(
        service.archiveClientCollectionInstance(INSTANCE_ID, CLIENT_ID),
      ).resolves.toBeUndefined();

      expect(
        instancesRepository.archiveOwnedActiveInstance,
      ).toHaveBeenCalledWith(INSTANCE_ID, CLIENT_ID, NOW);
    });

    it('is idempotent when the instance is already archived', async () => {
      const { service, instancesRepository } = createService();
      instancesRepository.findById.mockResolvedValue({
        status: InstancesStatus.ACTIVE,
        archived_at: NOW,
      });

      await expect(
        service.archiveClientCollectionInstance(INSTANCE_ID, CLIENT_ID),
      ).resolves.toBeUndefined();
      expect(
        instancesRepository.archiveOwnedActiveInstance,
      ).not.toHaveBeenCalled();
    });

    it('returns 404 when the client does not own the instance', async () => {
      const { service, instancesRepository } = createService();
      instancesRepository.findById.mockResolvedValue(null);

      await expect(
        service.archiveClientCollectionInstance(INSTANCE_ID, CLIENT_ID),
      ).rejects.toBeInstanceOf(NotFoundException);
    });

    it.each([
      InstancesStatus.PENDING,
      InstancesStatus.IN_PROGRESS,
      InstancesStatus.CANCELLED,
    ])('refuses to archive an instance with status %s', async (status) => {
      const { service, instancesRepository } = createService();
      instancesRepository.findById.mockResolvedValue({
        status,
        archived_at: null,
      });

      await expect(
        service.archiveClientCollectionInstance(INSTANCE_ID, CLIENT_ID),
      ).rejects.toBeInstanceOf(ConflictException);
    });

    it('accepts an archive completed by a concurrent request', async () => {
      const { service, instancesRepository } = createService();
      instancesRepository.findById
        .mockResolvedValueOnce({
          status: InstancesStatus.ACTIVE,
          archived_at: null,
        })
        .mockResolvedValueOnce({
          status: InstancesStatus.ACTIVE,
          archived_at: NOW,
        });
      instancesRepository.archiveOwnedActiveInstance.mockResolvedValue(false);

      await expect(
        service.archiveClientCollectionInstance(INSTANCE_ID, CLIENT_ID),
      ).resolves.toBeUndefined();
    });

    it('returns 409 when the instance changes without being archived', async () => {
      const { service, instancesRepository } = createService();
      instancesRepository.findById
        .mockResolvedValueOnce({
          status: InstancesStatus.ACTIVE,
          archived_at: null,
        })
        .mockResolvedValueOnce({
          status: InstancesStatus.ACTIVE,
          archived_at: null,
        });
      instancesRepository.archiveOwnedActiveInstance.mockResolvedValue(false);

      await expect(
        service.archiveClientCollectionInstance(INSTANCE_ID, CLIENT_ID),
      ).rejects.toBeInstanceOf(ConflictException);
    });
  });

  describe('archived instance mutations', () => {
    it('refuses to add images to an archived instance', async () => {
      const { service, instancesRepository, imagesStorage } = createService();
      instancesRepository.findById.mockResolvedValue({
        status: InstancesStatus.ACTIVE,
        archived_at: NOW,
      });

      await expect(
        service.addImages(INSTANCE_ID, CLIENT_ID, undefined),
      ).rejects.toBeInstanceOf(ConflictException);
      expect(imagesStorage.upload).not.toHaveBeenCalled();
    });

    it('refuses to delete images from an archived instance', async () => {
      const { service, instancesRepository, imagesStorage } = createService();
      instancesRepository.findOwnedImage.mockResolvedValue({
        id: '7296614c-63a3-41a3-a4de-a4bd7d32529d',
        storage_path: 'clients/client/instances/instance/image.jpg',
        instanceStatus: InstancesStatus.ACTIVE,
        instanceArchivedAt: NOW,
      });

      await expect(
        service.deleteImage(
          INSTANCE_ID,
          '7296614c-63a3-41a3-a4de-a4bd7d32529d',
          CLIENT_ID,
        ),
      ).rejects.toBeInstanceOf(ConflictException);
      expect(imagesStorage.remove).not.toHaveBeenCalled();
    });
  });

  describe('updateCustomName', () => {
    it('updates the custom name of an owned active instance', async () => {
      const { service, instancesRepository } = createService();
      instancesRepository.findById.mockResolvedValue({
        status: InstancesStatus.ACTIVE,
        archived_at: null,
      });
      instancesRepository.updateCustomName.mockResolvedValue(true);

      await expect(
        service.updateCustomName(INSTANCE_ID, CLIENT_ID, 'My Medusa'),
      ).resolves.toEqual({ customName: 'My Medusa' });

      expect(instancesRepository.updateCustomName).toHaveBeenCalledWith(
        INSTANCE_ID,
        CLIENT_ID,
        'My Medusa',
      );
    });

    it('restores the product name by storing null', async () => {
      const { service, instancesRepository } = createService();
      instancesRepository.findById.mockResolvedValue({
        status: InstancesStatus.ACTIVE,
        archived_at: null,
      });
      instancesRepository.updateCustomName.mockResolvedValue(true);

      await expect(
        service.updateCustomName(INSTANCE_ID, CLIENT_ID, null),
      ).resolves.toEqual({ customName: null });
      expect(instancesRepository.updateCustomName).toHaveBeenCalledWith(
        INSTANCE_ID,
        CLIENT_ID,
        null,
      );
    });

    it('returns 404 when the client does not own the instance', async () => {
      const { service, instancesRepository } = createService();
      instancesRepository.findById.mockResolvedValue(null);

      await expect(
        service.updateCustomName(INSTANCE_ID, CLIENT_ID, 'My Medusa'),
      ).rejects.toBeInstanceOf(NotFoundException);
      expect(instancesRepository.updateCustomName).not.toHaveBeenCalled();
    });

    it.each([
      {
        status: InstancesStatus.PENDING,
        archived_at: null,
      },
      {
        status: InstancesStatus.IN_PROGRESS,
        archived_at: null,
      },
      {
        status: InstancesStatus.CANCELLED,
        archived_at: null,
      },
      {
        status: InstancesStatus.ACTIVE,
        archived_at: NOW,
      },
    ])('refuses to update an unavailable instance', async (instance) => {
      const { service, instancesRepository } = createService();
      instancesRepository.findById.mockResolvedValue(instance);

      await expect(
        service.updateCustomName(INSTANCE_ID, CLIENT_ID, 'My Medusa'),
      ).rejects.toBeInstanceOf(ConflictException);
      expect(instancesRepository.updateCustomName).not.toHaveBeenCalled();
    });

    it('returns 409 when the instance state changes concurrently', async () => {
      const { service, instancesRepository } = createService();
      instancesRepository.findById.mockResolvedValue({
        status: InstancesStatus.ACTIVE,
        archived_at: null,
      });
      instancesRepository.updateCustomName.mockResolvedValue(false);

      await expect(
        service.updateCustomName(INSTANCE_ID, CLIENT_ID, 'My Medusa'),
      ).rejects.toBeInstanceOf(ConflictException);
    });
  });

  describe('updateStatus', () => {
    it('does not allow clients to cancel completed orders', async () => {
      const { service, instancesRepository } = createService();
      instancesRepository.findById.mockResolvedValue({
        status: InstancesStatus.ACTIVE,
        archived_at: null,
      });

      await expect(
        service.updateStatus(INSTANCE_ID, InstancesStatus.CANCELLED, {
          userId: CLIENT_ID,
          role: Role.Client,
        }),
      ).rejects.toBeInstanceOf(ConflictException);
      expect(instancesRepository.updateStatus).not.toHaveBeenCalled();
    });
  });
});
