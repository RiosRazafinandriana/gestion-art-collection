export enum Role {
  Admin = 'admin',
  Client = 'client',
}

export function isRole(value: unknown): value is Role {
  return value === Role.Admin || value === Role.Client;
}
