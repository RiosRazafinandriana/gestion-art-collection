import type { ConfigService } from '@nestjs/config';
import { ResendTransactionalMailer } from './resend-transactional-mailer.service';

function createMailer() {
  const configService = {
    getOrThrow: jest.fn((key: string) => {
      if (key === 'RESEND_API_KEY') {
        return 're_test';
      }

      return 'Médusa <noreply@example.com>';
    }),
  };

  return new ResendTransactionalMailer(
    configService as unknown as ConfigService,
  );
}

describe('ResendTransactionalMailer', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('sends escaped HTML and a plain-text fallback through Resend', async () => {
    const fetchMock = jest
      .spyOn(global, 'fetch')
      .mockResolvedValue(new Response(null, { status: 200 }));
    const mailer = createMailer();

    await mailer.sendPasswordReset({
      recipient: 'marie@example.com',
      firstName: '<Marie>',
      resetUrl:
        'https://portal.example.com/reset-password?token=abc&portal=client',
      expiresInMinutes: 30,
    });

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [, options] = fetchMock.mock.calls[0];
    expect(options?.headers).toEqual({
      Authorization: 'Bearer re_test',
      'Content-Type': 'application/json',
    });
    if (typeof options?.body !== 'string') {
      throw new Error('Expected a JSON request body');
    }

    const body = JSON.parse(options.body) as {
      html: string;
      text: string;
      to: string[];
    };
    expect(body.to).toEqual(['marie@example.com']);
    expect(body.html).toContain('&lt;Marie&gt;');
    expect(body.html).toContain('token=abc&amp;portal=client');
    expect(body.text).toContain('token=abc&portal=client');
  });

  it('rejects a failed Resend response without exposing its body', async () => {
    jest
      .spyOn(global, 'fetch')
      .mockResolvedValue(new Response('provider details', { status: 422 }));
    const mailer = createMailer();

    await expect(
      mailer.sendPasswordReset({
        recipient: 'marie@example.com',
        firstName: 'Marie',
        resetUrl: 'https://portal.example.com/reset-password?token=abc',
        expiresInMinutes: 30,
      }),
    ).rejects.toThrow('Password reset email failed with status 422');
  });
});
