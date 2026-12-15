import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ApiError } from '../api/http'
import { resetPassword } from '../auth/auth.api'
import ResetPasswordPage from './ResetPasswordPage'

vi.mock('../auth/auth.api', () => ({
  resetPassword: vi.fn(),
}))

const TOKEN = 'a'.repeat(43)

function LocationProbe() {
  const location = useLocation()
  return <output data-testid="location">{location.search}</output>
}

function LoginDestination() {
  const location = useLocation()
  const passwordChanged =
    typeof location.state === 'object' &&
    location.state !== null &&
    'passwordChanged' in location.state &&
    location.state.passwordChanged === true

  return (
    <p>
      Connexion {location.pathname}: {String(passwordChanged)}
    </p>
  )
}

function renderPage(
  initialEntry = `/reset-password?token=${TOKEN}&portal=client`,
) {
  return render(
    <MemoryRouter initialEntries={[initialEntry]}>
      <LocationProbe />
      <Routes>
        <Route path="/reset-password" element={<ResetPasswordPage />} />
        <Route path="/client" element={<LoginDestination />} />
        <Route path="/representative" element={<LoginDestination />} />
        <Route path="/client/forgot-password" element={<p>Nouveau lien</p>} />
        <Route path="/" element={<p>Accueil</p>} />
      </Routes>
    </MemoryRouter>,
  )
}

describe('ResetPasswordPage', () => {
  beforeEach(() => {
    vi.mocked(resetPassword).mockReset()
    vi.mocked(resetPassword).mockResolvedValue(undefined)
  })

  it('captures the token and removes it from the router location', async () => {
    renderPage()

    expect(screen.getByLabelText('Nouveau mot de passe')).toBeInTheDocument()
    await waitFor(() =>
      expect(screen.getByTestId('location')).toHaveTextContent(''),
    )
  })

  it('rejects a missing or malformed token', () => {
    renderPage('/reset-password?token=short&portal=client')

    expect(screen.getByRole('alert')).toHaveTextContent(
      'Ce lien est invalide ou a expiré',
    )
    expect(
      screen.queryByLabelText('Nouveau mot de passe'),
    ).not.toBeInTheDocument()
  })

  it('validates password byte length and confirmation before the API call', async () => {
    const user = userEvent.setup()
    renderPage()

    await user.type(screen.getByLabelText('Nouveau mot de passe'), 'short')
    await user.type(screen.getByLabelText('Confirmation'), 'different')
    await user.click(
      screen.getByRole('button', { name: 'Modifier le mot de passe' }),
    )
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'entre 8 et 72 octets',
    )

    await user.clear(screen.getByLabelText('Nouveau mot de passe'))
    await user.type(
      screen.getByLabelText('Nouveau mot de passe'),
      'new-password',
    )
    await user.click(
      screen.getByRole('button', { name: 'Modifier le mot de passe' }),
    )
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'ne correspondent pas',
    )
    expect(resetPassword).not.toHaveBeenCalled()
  })

  it('resets the password and redirects with the existing success notice state', async () => {
    const user = userEvent.setup()
    renderPage()

    await user.type(
      screen.getByLabelText('Nouveau mot de passe'),
      'new-password',
    )
    await user.type(screen.getByLabelText('Confirmation'), 'new-password')
    await user.click(
      screen.getByRole('button', { name: 'Modifier le mot de passe' }),
    )

    await waitFor(() =>
      expect(resetPassword).toHaveBeenCalledWith({
        token: TOKEN,
        new_password: 'new-password',
      }),
    )
    expect(
      await screen.findByText('Connexion /client: true'),
    ).toBeInTheDocument()
  })

  it('returns representatives to their own login page', async () => {
    const user = userEvent.setup()
    renderPage(`/reset-password?token=${TOKEN}&portal=representative`)

    await user.type(
      screen.getByLabelText('Nouveau mot de passe'),
      'new-password',
    )
    await user.type(screen.getByLabelText('Confirmation'), 'new-password')
    await user.click(
      screen.getByRole('button', { name: 'Modifier le mot de passe' }),
    )

    expect(
      await screen.findByText('Connexion /representative: true'),
    ).toBeInTheDocument()
  })

  it('turns a backend 400 into the generic invalid-link state', async () => {
    const user = userEvent.setup()
    vi.mocked(resetPassword).mockRejectedValue(
      new ApiError(400, 'Invalid or expired password reset token', [], null),
    )
    renderPage()

    await user.type(
      screen.getByLabelText('Nouveau mot de passe'),
      'new-password',
    )
    await user.type(screen.getByLabelText('Confirmation'), 'new-password')
    await user.click(
      screen.getByRole('button', { name: 'Modifier le mot de passe' }),
    )

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Ce lien est invalide ou a expiré',
    )
  })
})
