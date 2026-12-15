export interface SendPasswordResetMailInput {
  recipient: string;
  firstName: string;
  resetUrl: string;
  expiresInMinutes: number;
}

export interface TransactionalMailer {
  sendPasswordReset(input: SendPasswordResetMailInput): Promise<void>;
}
