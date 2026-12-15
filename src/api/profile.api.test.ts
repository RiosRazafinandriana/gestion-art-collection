import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  changeCurrentUserPassword,
  getCurrentUserProfile,
  InvalidProfileResponseError,
  updateCurrentUserProfile,
} from './profile.api'

const profile = {
  id: '550e8400-e29b-41d4-a716-446655440000',
  firstName: 'Marie',
  lastName: 'Dupont',
  email: 'marie@example.com',
  role: 'client' as const,
}

describe('profile API', () => {
  const fetchMock = vi.fn<typeof fetch>()

  beforeEach(() => {
    vi.stubGlobal('fetch', fetchMock)
  })

  afterEach(() => {
    fetchMock.mockReset()
    vi.unstubAllGlobals()
  })

  it('loads and validates the current profile', async () => {
    fetchMock.mockResolvedValue(
      new Response(JSON.stringify(profile), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }),
    )

    await expect(
      getCurrentUserProfile({ accessToken: 'access-token' }),
    ).resolves.toEqual(profile)
    expect(String(fetchMock.mock.calls[0][0])).toMatch(/\/users\/me$/)
    expect(fetchMock.mock.calls[0][1]).toEqual(
      expect.objectContaining({
        method: 'GET',
        headers: expect.any(Headers),
      }),
    )

    const headers = fetchMock.mock.calls[0][1]?.headers as Headers
    expect(headers.get('Authorization')).toBe('Bearer access-token')
  })

  it('rejects a malformed profile response', async () => {
    fetchMock.mockResolvedValue(
      new Response(JSON.stringify({ ...profile, email: '' }), { status: 200 }),
    )

    await expect(
      getCurrentUserProfile({ accessToken: 'access-token' }),
    ).rejects.toBeInstanceOf(InvalidProfileResponseError)
  })

  it('sends only the requested profile changes', async () => {
    fetchMock.mockResolvedValue(
      new Response(JSON.stringify({ ...profile, firstName: 'Jeanne' }), {
        status: 200,
      }),
    )

    await updateCurrentUserProfile({
      accessToken: 'access-token',
      changes: { first_name: 'Jeanne' },
    })

    const options = fetchMock.mock.calls[0][1]
    expect(String(fetchMock.mock.calls[0][0])).toMatch(/\/users\/me$/)
    expect(options?.method).toBe('PATCH')
    expect(options?.body).toBe(JSON.stringify({ first_name: 'Jeanne' }))
  })

  it('changes the password through the authenticated endpoint', async () => {
    fetchMock.mockResolvedValue(new Response(null, { status: 204 }))

    await changeCurrentUserPassword({
      accessToken: 'access-token',
      request: {
        current_password: 'old-password',
        new_password: 'new-password',
      },
    })

    const options = fetchMock.mock.calls[0][1]
    expect(String(fetchMock.mock.calls[0][0])).toMatch(/\/auth\/password$/)
    expect(options?.method).toBe('PATCH')
    expect(options?.body).toBe(
      JSON.stringify({
        current_password: 'old-password',
        new_password: 'new-password',
      }),
    )
  })
})
