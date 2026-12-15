import { validate } from 'class-validator';
import { ChangePasswordDto } from './change-password.dto';

describe('ChangePasswordDto', () => {
  it('accepts passwords between 8 and 72 bytes', async () => {
    const dto = new ChangePasswordDto();
    dto.current_password = 'old-password';
    dto.new_password = 'new-password';

    await expect(validate(dto)).resolves.toHaveLength(0);
  });

  it.each([
    ['current_password', 'short'],
    ['new_password', 'a'.repeat(73)],
  ] as const)('rejects an invalid %s', async (property, value) => {
    const dto = new ChangePasswordDto();
    dto.current_password = 'old-password';
    dto.new_password = 'new-password';
    dto[property] = value;

    const errors = await validate(dto);

    expect(errors.some((error) => error.property === property)).toBe(true);
  });
});
