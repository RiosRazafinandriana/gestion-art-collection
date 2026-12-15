import type { AuthService } from './auth.service';
import { AuthController } from './auth.controller';
import type { PasswordResetService } from './password-reset/password-reset.service';

function createController() {
  const passwordResetService = {
    requestPasswordReset: jest.fn(),
    resetPassword: jest.fn(),
  };

  return {
    passwordResetService,
    controller: new AuthController(
      {} as AuthService,
      passwordResetService as unknown as PasswordResetService,
    ),
  };
}

describe('AuthController password reset', () => {
  it('returns the same accepted response after a reset request', async () => {
    const { controller, passwordResetService } = createController();

    await expect(
      controller.forgotPassword({ email: 'marie@example.com' }),
    ).resolves.toEqual({
      message: 'If an active account exists, a reset email has been sent',
    });
    expect(passwordResetService.requestPasswordReset).toHaveBeenCalledWith(
      'marie@example.com',
    );
  });

  it('delegates reset token consumption', async () => {
    const { controller, passwordResetService } = createController();

    await controller.resetPassword({
      token: 'a'.repeat(43),
      new_password: 'new-password',
    });

    expect(passwordResetService.resetPassword).toHaveBeenCalledWith(
      'a'.repeat(43),
      'new-password',
    );
  });
});
