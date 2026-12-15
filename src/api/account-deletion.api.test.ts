import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  cancelAccountDeletion,
  InvalidAccountDeletionResponseError,
  requestAccountDeletion,
} from './account-deletion.api'

describe('account deletion API', () => {
  const fetchMock = vi.fn<typeof fetch>()

  beforeEach(() => {
    vi.stubGlobal('fetch', fetchMock)
  })

  afterEach(() => {
    fetchMock.mockReset()
    vi.unstubAllGlobals()
  })

  it('schedules deletion through the authenticated owner endpoint', async () => {
    fetchMock.mockResolvedValue(
      new Response(
        JSON.stringify({ scheduledFor: '2026-10-24T08:00:00.000Z' }),
        { status: 202 },
      ),
    )

    await expect(
      requestAccountDeletion({
        accessToken: 'access-token',
        currentPassword: 'current-password',
      }),
    ).resolves.toEqual({ scheduledFor: '2026-10-24T08:00:00.000Z' })

    const options = fetchMock.mock.calls[0][1]
    expect(String(fetchMock.mock.calls[0][0])).toMatch(
      /\/users\/me\/deletion-request$/,
    )
    expect(options?.method).toBe('POST')
    expect((options?.headers as Headers).get('Authorization')).toBe(
      'Bearer access-token',
    )
    expect(options?.body).toBe(
      JSON.stringify({ current_password: 'current-password' }),
    )
  })

  it('rejects a malformed deletion schedule', async () => {
    fetchMock.mockResolvedValue(
      new Response(JSON.stringify({ scheduledFor: 'not-a-date' }), {
        status: 202,
      }),
    )

    await expect(
      requestAccountDeletion({
        accessToken: 'access-token',
        currentPassword: 'current-password',
      }),
    ).rejects.toBeInstanceOf(InvalidAccountDeletionResponseError)
  })

  it('normalizes the email when cancelling deletion', async () => {
    fetchMock.mockResolvedValue(new Response(null, { status: 204 }))

    await cancelAccountDeletion({
      email: '  CLIENT@EXAMPLE.COM ',
      password: 'current-password',
    })

    const options = fetchMock.mock.calls[0][1]
    expect(String(fetchMock.mock.calls[0][0])).toMatch(
      /\/auth\/cancel-account-deletion$/,
    )
    expect(options?.method).toBe('POST')
    expect(options?.body).toBe(
      JSON.stringify({
        email: 'client@example.com',
        password: 'current-password',
      }),
    )
  })
})
