import type { ConfigService } from '@nestjs/config';
import { PasswordResetTokenService } from './password-reset-token.service';

function createService(ttl?: string) {
  const configService = {
    get: jest.fn().mockReturnValue(ttl),
  };

  return new PasswordResetTokenService(
    configService as unknown as ConfigService,
  );
}

describe('PasswordResetTokenService', () => {
  it('generates independent 256-bit base64url tokens', () => {
    const service = createService();
    const first = service.generateToken();
    const second = service.generateToken();

    expect(first).toMatch(/^[A-Za-z0-9_-]{43}$/);
    expect(second).toMatch(/^[A-Za-z0-9_-]{43}$/);
    expect(first).not.toBe(second);
  });

  it('hashes tokens to deterministic SHA-256 values', () => {
    const service = createService();

    expect(service.hashToken('token')).toBe(
      '3c469e9d6c5875d37a43f353d4f88e61fcf812c66eee3457465a40b0da4153e0',
    );
  });

  it('uses the configured expiration duration', () => {
    const service = createService('45');
    const now = new Date('2026-09-21T10:00:00.000Z');

    expect(service.createExpirationDate(now).toISOString()).toBe(
      '2026-09-21T10:45:00.000Z',
    );
  });

  it.each(['0', '4', '121', '1.5', 'invalid'])(
    'rejects invalid TTL %s',
    (ttl) => {
      expect(() => createService(ttl)).toThrow('PASSWORD_RESET_TTL_MINUTES');
    },
  );
});
