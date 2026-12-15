import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { UpdateInstanceCustomNameDto } from './update-instance-custom-name.dto';

async function validateCustomName(customName?: unknown) {
  const dto = plainToInstance(UpdateInstanceCustomNameDto, { customName });

  return {
    dto,
    errors: await validate(dto),
  };
}

describe('UpdateInstanceCustomNameDto', () => {
  it('trims a valid custom name', async () => {
    const { dto, errors } = await validateCustomName('  My Medusa  ');

    expect(errors).toHaveLength(0);
    expect(dto.customName).toBe('My Medusa');
  });

  it('accepts null to restore the product name', async () => {
    const { errors } = await validateCustomName(null);

    expect(errors).toHaveLength(0);
  });

  it.each([undefined, '', '   ', 42])(
    'rejects invalid value %p',
    async (customName) => {
      const { errors } = await validateCustomName(customName);

      expect(errors).not.toHaveLength(0);
    },
  );

  it('rejects a custom name longer than 255 characters', async () => {
    const { errors } = await validateCustomName('a'.repeat(256));

    expect(errors).not.toHaveLength(0);
  });
});
