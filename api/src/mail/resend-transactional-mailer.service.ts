import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type {
  SendPasswordResetMailInput,
  TransactionalMailer,
} from './mail.types';

const RESEND_EMAILS_ENDPOINT = 'https://api.resend.com/emails';
const EMAIL_REQUEST_TIMEOUT_MS = 10_000;

function escapeHtml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#039;');
}

@Injectable()
export class ResendTransactionalMailer implements TransactionalMailer {
  constructor(private readonly configService: ConfigService) {}

  async sendPasswordReset(input: SendPasswordResetMailInput): Promise<void> {
    const apiKey = this.configService.getOrThrow<string>('RESEND_API_KEY');
    const from = this.configService.getOrThrow<string>('MAIL_FROM');
    const safeFirstName = escapeHtml(input.firstName);
    const safeResetUrl = escapeHtml(input.resetUrl);
    const minutes = input.expiresInMinutes;

    const response = await fetch(RESEND_EMAILS_ENDPOINT, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from,
        to: [input.recipient],
        subject: 'Réinitialisation de votre mot de passe Médusa',
        html: [
          `<p>Bonjour ${safeFirstName},</p>`,
          '<p>Vous avez demandé à réinitialiser votre mot de passe Médusa.</p>',
          `<p><a href="${safeResetUrl}" rel="noreferrer">Créer un nouveau mot de passe</a></p>`,
          `<p>Ce lien expirera dans ${minutes} minutes et ne peut être utilisé qu’une fois.</p>`,
          '<p>Si vous n’êtes pas à l’origine de cette demande, ignorez cet e-mail.</p>',
        ].join(''),
        text: [
          `Bonjour ${input.firstName},`,
          '',
          'Vous avez demandé à réinitialiser votre mot de passe Médusa.',
          input.resetUrl,
          '',
          `Ce lien expirera dans ${minutes} minutes et ne peut être utilisé qu’une fois.`,
          'Si vous n’êtes pas à l’origine de cette demande, ignorez cet e-mail.',
        ].join('\n'),
        tags: [{ name: 'category', value: 'password_reset' }],
      }),
      signal: AbortSignal.timeout(EMAIL_REQUEST_TIMEOUT_MS),
    });

    if (!response.ok) {
      throw new Error(
        `Password reset email failed with status ${response.status}`,
      );
    }
  }
}
