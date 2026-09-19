import { BadRequestException, NotFoundException } from '@nestjs/common';
import { Role } from '../common/auth/role.enum';
import type { UsersRepository } from './users.repository';
import { UsersService } from './users.service';

const USER_ID = '550e8400-e29b-41d4-a716-446655440000';

function createService() {
  const repository = {
    findProfileById: jest.fn(),
    updateProfile: jest.fn(),
  };

  return {
    repository,
    service: new UsersService(repository as unknown as UsersRepository),
  };
}

describe('UsersService profile management', () => {
  const profile = {
    id: USER_ID,
    firstName: 'Marie',
    lastName: 'Dupont',
    email: 'marie@example.com',
    role: Role.Client,
  };

  it('returns the current user profile', async () => {
    const { repository, service } = createService();
    repository.findProfileById.mockResolvedValue(profile);

    await expect(service.getCurrentProfile(USER_ID)).resolves.toEqual(profile);
    expect(repository.findProfileById).toHaveBeenCalledWith(USER_ID);
  });

  it('returns 404 when the profile cannot be found', async () => {
    const { repository, service } = createService();
    repository.findProfileById.mockResolvedValue(null);

    await expect(service.getCurrentProfile(USER_ID)).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });

  it('normalizes and updates only supported profile fields', async () => {
    const { repository, service } = createService();
    repository.updateProfile.mockResolvedValue({
      ...profile,
      firstName: 'Jeanne',
      email: 'jeanne@example.com',
    });

    await expect(
      service.updateCurrentProfile(USER_ID, {
        first_name: '  Jeanne  ',
        email: '  JEANNE@EXAMPLE.COM ',
      }),
    ).resolves.toEqual({
      ...profile,
      firstName: 'Jeanne',
      email: 'jeanne@example.com',
    });
    expect(repository.updateProfile).toHaveBeenCalledWith(USER_ID, {
      firstName: 'Jeanne',
      lastName: undefined,
      email: 'jeanne@example.com',
    });
  });

  it('rejects an empty profile update', async () => {
    const { repository, service } = createService();

    await expect(
      service.updateCurrentProfile(USER_ID, {}),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(repository.updateProfile).not.toHaveBeenCalled();
  });
});
