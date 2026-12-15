import { validate } from 'class-validator';
import { ClientManagementStatus } from '../client-management-status.enum';
import { UpdateClientStatusDto } from './update-client-status.dto';

describe('UpdateClientStatusDto', () => {
  it('accepts the suspended status', async () => {
    const dto = new UpdateClientStatusDto();
    dto.status = ClientManagementStatus.Suspended;

    await expect(validate(dto)).resolves.toHaveLength(0);
  });

  it.each(['active', 'pending', 'deleted', 'unknown'])(
    'rejects the %s status',
    async (status) => {
      const dto = new UpdateClientStatusDto();
      dto.status = status as ClientManagementStatus;

      const errors = await validate(dto);

      expect(errors.some((error) => error.property === 'status')).toBe(true);
    },
  );
});
