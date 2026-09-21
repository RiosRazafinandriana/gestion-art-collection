import { ValidationPipe } from '@nestjs/common';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { Test, TestingModule } from '@nestjs/testing';
import { ThrottlerModule } from '@nestjs/throttler';
import request from 'supertest';
import { AuthController } from '../src/auth/auth.controller';
import { AuthService } from '../src/auth/auth.service';
import { PasswordResetService } from '../src/auth/password-reset/password-reset.service';

describe('Password reset endpoints (e2e)', () => {
  let app: NestExpressApplication;
  const passwordResetService = {
    requestPasswordReset: jest.fn(),
    resetPassword: jest.fn(),
  };

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [
        ThrottlerModule.forRoot([{ name: 'default', ttl: 60_000, limit: 100 }]),
      ],
      controllers: [AuthController],
      providers: [
        { provide: AuthService, useValue: {} },
        { provide: PasswordResetService, useValue: passwordResetService },
      ],
    }).compile();

    app = moduleFixture.createNestApplication<NestExpressApplication>();
    app.set('trust proxy', true);
    app.useGlobalPipes(
      new ValidationPipe({ whitelist: true, transform: true }),
    );
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('returns a generic 202 response for a valid request', async () => {
    await request(app.getHttpServer())
      .post('/auth/forgot-password')
      .set('X-Forwarded-For', '198.51.100.1')
      .send({ email: 'marie@example.com' })
      .expect(202)
      .expect({
        message: 'If an active account exists, a reset email has been sent',
      });

    expect(passwordResetService.requestPasswordReset).toHaveBeenCalledWith(
      'marie@example.com',
    );
  });

  it('rejects a malformed email before invoking the service', async () => {
    await request(app.getHttpServer())
      .post('/auth/forgot-password')
      .set('X-Forwarded-For', '198.51.100.2')
      .send({ email: 'not-an-email' })
      .expect(400);

    expect(passwordResetService.requestPasswordReset).not.toHaveBeenCalled();
  });

  it('returns 204 after a valid password reset', async () => {
    const token = 'a'.repeat(43);

    await request(app.getHttpServer())
      .post('/auth/reset-password')
      .set('X-Forwarded-For', '198.51.100.3')
      .send({ token, new_password: 'new-password' })
      .expect(204)
      .expect('');

    expect(passwordResetService.resetPassword).toHaveBeenCalledWith(
      token,
      'new-password',
    );
  });

  it('rejects malformed reset data before invoking the service', async () => {
    await request(app.getHttpServer())
      .post('/auth/reset-password')
      .set('X-Forwarded-For', '198.51.100.4')
      .send({ token: 'short', new_password: 'short' })
      .expect(400);

    expect(passwordResetService.resetPassword).not.toHaveBeenCalled();
  });

  it('rate limits repeated reset requests from the same address', async () => {
    const sourceAddress = '198.51.100.5';

    for (let attempt = 0; attempt < 5; attempt += 1) {
      await request(app.getHttpServer())
        .post('/auth/forgot-password')
        .set('X-Forwarded-For', sourceAddress)
        .send({ email: 'marie@example.com' })
        .expect(202);
    }

    await request(app.getHttpServer())
      .post('/auth/forgot-password')
      .set('X-Forwarded-For', sourceAddress)
      .send({ email: 'marie@example.com' })
      .expect(429);
  });
});
