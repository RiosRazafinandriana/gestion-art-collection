import { validate } from 'class-validator';
import { CancelAccountDeletionDto } from './cancel-account-deletion.dto';
import { RequestAccountDeletionDto } from './request-account-deletion.dto';

describe('account deletion DTOs', () => {
  it('accepts a valid current password', async () => {
    const dto = new RequestAccountDeletionDto();
    dto.current_password = 'current-password';

    await expect(validate(dto)).resolves.toHaveLength(0);
  });

  it('rejects a password outside the bcrypt byte limits', async () => {
    const dto = new RequestAccountDeletionDto();
    dto.current_password = 'short';

    const errors = await validate(dto);
    expect(errors.some((error) => error.property === 'current_password')).toBe(
      true,
    );
  });

  it('validates cancellation credentials', async () => {
    const dto = new CancelAccountDeletionDto();
    dto.email = 'client@example.com';
    dto.password = 'password';

    await expect(validate(dto)).resolves.toHaveLength(0);
  });
});
