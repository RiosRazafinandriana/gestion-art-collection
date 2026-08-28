import { validate } from 'class-validator';
import { RegistrationDecisionStatus } from '../../registration-decision-status.enum';
import { RegistrationDecisionDto } from './registration-decision.dto';

const USER_ID = '550e8400-e29b-41d4-a716-446655440000';

describe('RegistrationDecisionDto', () => {
  it.each([
    RegistrationDecisionStatus.Active,
    RegistrationDecisionStatus.Rejected,
  ])('accepts the %s decision', async (status) => {
    const dto = new RegistrationDecisionDto();
    dto.userId = USER_ID;
    dto.status = status;

    await expect(validate(dto)).resolves.toHaveLength(0);
  });

  it.each(['pending', 'suspended', 'unknown'])(
    'rejects the %s status',
    async (status) => {
      const dto = new RegistrationDecisionDto();
      dto.userId = USER_ID;
      dto.status = status as RegistrationDecisionStatus;

      const errors = await validate(dto);

      expect(errors.some((error) => error.property === 'status')).toBe(true);
    },
  );
});
