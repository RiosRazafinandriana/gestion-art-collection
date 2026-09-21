import { validate } from 'class-validator';
import { ResetPasswordDto } from './reset-password.dto';

const VALID_TOKEN = 'a'.repeat(43);

describe('ResetPasswordDto', () => {
  it('accepts a base64url token and a password between 8 and 72 bytes', async () => {
    const dto = new ResetPasswordDto();
    dto.token = VALID_TOKEN;
    dto.new_password = 'new-password';

    await expect(validate(dto)).resolves.toHaveLength(0);
  });

  it.each(['a'.repeat(42), 'a'.repeat(44), `${'a'.repeat(42)}+`])(
    'rejects malformed token %s',
    async (token) => {
      const dto = new ResetPasswordDto();
      dto.token = token;
      dto.new_password = 'new-password';

      expect(await validate(dto)).not.toHaveLength(0);
    },
  );

  it.each(['short', 'é'.repeat(37)])(
    'rejects password outside bcrypt byte limits',
    async (password) => {
      const dto = new ResetPasswordDto();
      dto.token = VALID_TOKEN;
      dto.new_password = password;

      expect(await validate(dto)).not.toHaveLength(0);
    },
  );
});
