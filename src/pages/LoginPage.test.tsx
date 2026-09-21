import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { useAuth } from '../auth/AuthContext'
import LoginPage from './LoginPage'

vi.mock('../auth/AuthContext', () => ({
  useAuth: vi.fn(),
}))

describe('LoginPage password recovery navigation', () => {
  beforeEach(() => {
    vi.mocked(useAuth).mockReturnValue({
      status: 'anonymous',
      user: null,
      accessToken: null,
      expiresAt: null,
      sessionError: null,
      signIn: vi.fn(),
      refreshSession: vi.fn(),
      signOut: vi.fn(),
    })
  })

  it.each(['client', 'representative'] as const)(
    'opens the %s password recovery route',
    async (portal) => {
      const user = userEvent.setup()
      render(
        <MemoryRouter initialEntries={[`/${portal}`]}>
          <Routes>
            <Route
              path={`/${portal}`}
              element={<LoginPage portal={portal} />}
            />
            <Route
              path={`/${portal}/forgot-password`}
              element={<p>Récupération {portal}</p>}
            />
          </Routes>
        </MemoryRouter>,
      )

      await user.click(
        screen.getByRole('button', { name: 'Mot de passe oublié ?' }),
      )

      expect(screen.getByText(`Récupération ${portal}`)).toBeInTheDocument()
    },
  )
})
