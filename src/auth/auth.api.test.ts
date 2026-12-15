import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { requestPasswordReset, resetPassword } from './auth.api'

describe('password reset API', () => {
  const fetchMock = vi.fn<typeof fetch>()

  beforeEach(() => {
    vi.stubGlobal('fetch', fetchMock)
  })

  afterEach(() => {
    fetchMock.mockReset()
    vi.unstubAllGlobals()
  })

  it('requests a reset link for an email address', async () => {
    fetchMock.mockResolvedValue(
      new Response(
        JSON.stringify({
          message: 'If an active account exists, a reset email has been sent',
        }),
        { status: 202 },
      ),
    )

    await requestPasswordReset('marie@example.com')

    const [url, options] = fetchMock.mock.calls[0]
    expect(String(url)).toMatch(/\/auth\/forgot-password$/)
    expect(options?.method).toBe('POST')
    expect(options?.body).toBe(JSON.stringify({ email: 'marie@example.com' }))
  })

  it('submits a new password and accepts an empty 204 response', async () => {
    fetchMock.mockResolvedValue(new Response(null, { status: 204 }))

    await resetPassword({
      token: 'a'.repeat(43),
      new_password: 'new-password',
    })

    const [url, options] = fetchMock.mock.calls[0]
    expect(String(url)).toMatch(/\/auth\/reset-password$/)
    expect(options?.method).toBe('POST')
    expect(options?.body).toBe(
      JSON.stringify({
        token: 'a'.repeat(43),
        new_password: 'new-password',
      }),
    )
  })
})
