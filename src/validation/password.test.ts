import { describe, expect, it } from 'vitest'
import { getPasswordByteLength, hasValidPasswordByteLength } from './password'

describe('password validation', () => {
  it.each([
    ['a'.repeat(8), true],
    ['a'.repeat(72), true],
    ['a'.repeat(7), false],
    ['a'.repeat(73), false],
  ])('validates the bcrypt byte limits', (password, expected) => {
    expect(hasValidPasswordByteLength(password)).toBe(expected)
  })

  it('counts UTF-8 bytes instead of JavaScript characters', () => {
    expect(getPasswordByteLength('éééé')).toBe(8)
    expect(hasValidPasswordByteLength('éééé')).toBe(true)
  })
})
