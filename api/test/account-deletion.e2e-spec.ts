import { ValidationPipe } from '@nestjs/common';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { Test, type TestingModule } from '@nestjs/testing';
import request from 'supertest';
import { AccountDeletionService } from '../src/account-deletion/account-deletion.service';
import { AppModule } from '../src/app.module';

describe('Account deletion endpoints (e2e)', () => {
  let app: NestExpressApplication;
  const accountDeletionService = {
    requestDeletion: jest.fn(),
    cancelDeletion: jest.fn(),
    purgeDueAccounts: jest.fn().mockResolvedValue({
      examined: 0,
      purged: 0,
      deferred: 0,
      failed: 0,
    }),
  };

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(AccountDeletionService)
      .useValue(accountDeletionService)
      .compile();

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

  it('cancels a pending deletion with valid credentials', async () => {
    accountDeletionService.cancelDeletion.mockResolvedValue(undefined);

    await request(app.getHttpServer())
      .post('/auth/cancel-account-deletion')
      .set('X-Forwarded-For', '198.51.100.20')
      .send({ email: 'client@example.com', password: 'current-password' })
      .expect(204)
      .expect('');

    expect(accountDeletionService.cancelDeletion).toHaveBeenCalledWith(
      'client@example.com',
      'current-password',
    );
  });

  it('rejects malformed cancellation credentials', async () => {
    await request(app.getHttpServer())
      .post('/auth/cancel-account-deletion')
      .set('X-Forwarded-For', '198.51.100.21')
      .send({ email: 'invalid', password: '' })
      .expect(400);

    expect(accountDeletionService.cancelDeletion).not.toHaveBeenCalled();
  });

  it('does not expose account deletion without authentication', async () => {
    await request(app.getHttpServer())
      .post('/users/me/deletion-request')
      .send({ current_password: 'current-password' })
      .expect(401);

    expect(accountDeletionService.requestDeletion).not.toHaveBeenCalled();
  });
});
