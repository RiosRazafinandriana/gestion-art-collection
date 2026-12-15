import { Injectable } from '@nestjs/common';
import * as bcrypt from 'bcrypt';

const PASSWORD_HASH_ROUNDS = 12;

@Injectable()
export class PasswordHashService {
  hash(password: string): Promise<string> {
    return bcrypt.hash(password, PASSWORD_HASH_ROUNDS);
  }

  async matches(password: string, passwordHash: string): Promise<boolean> {
    try {
      return await bcrypt.compare(password, passwordHash);
    } catch {
      return false;
    }
  }
}
