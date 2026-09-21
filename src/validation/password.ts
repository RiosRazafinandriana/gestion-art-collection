export const MIN_PASSWORD_BYTES = 8
export const MAX_PASSWORD_BYTES = 72

export function getPasswordByteLength(password: string): number {
  return new TextEncoder().encode(password).length
}

export function hasValidPasswordByteLength(password: string): boolean {
  const byteLength = getPasswordByteLength(password)
  return byteLength >= MIN_PASSWORD_BYTES && byteLength <= MAX_PASSWORD_BYTES
}