import { validate } from 'class-validator';
import { ForgotPasswordDto } from './forgot-password.dto';

describe('ForgotPasswordDto', () => {
  it('accepts a valid email address', async () => {
    const dto = new ForgotPasswordDto();
    dto.email = 'marie@example.com';

    await expect(validate(dto)).resolves.toHaveLength(0);
  });

  it.each(['not-an-email', `${'a'.repeat(250)}@example.com`])(
    'rejects invalid email %s',
    async (email) => {
      const dto = new ForgotPasswordDto();
      dto.email = email;

      expect(await validate(dto)).not.toHaveLength(0);
    },
  );
});
