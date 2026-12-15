import { validate } from 'class-validator';
import { UpdateCurrentUserDto } from './update-current-user.dto';

describe('UpdateCurrentUserDto', () => {
  it('accepts each supported profile field', async () => {
    const dto = new UpdateCurrentUserDto();
    dto.first_name = 'Marie';
    dto.last_name = 'Dupont';
    dto.email = 'marie@example.com';

    await expect(validate(dto)).resolves.toHaveLength(0);
  });

  it.each([
    ['first_name', '   '],
    ['last_name', '\t'],
    ['email', 'not-an-email'],
  ] as const)('rejects an invalid %s', async (property, value) => {
    const dto = new UpdateCurrentUserDto();
    dto[property] = value;

    const errors = await validate(dto);

    expect(errors.some((error) => error.property === property)).toBe(true);
  });

  it('rejects names longer than 255 characters', async () => {
    const dto = new UpdateCurrentUserDto();
    dto.first_name = 'a'.repeat(256);

    const errors = await validate(dto);

    expect(errors.some((error) => error.property === 'first_name')).toBe(true);
  });
});
