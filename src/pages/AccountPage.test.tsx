import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import {
  changeCurrentUserPassword,
  getCurrentUserProfile,
  updateCurrentUserProfile,
} from '../api/profile.api'
import { requestAccountDeletion } from '../api/account-deletion.api'
import { useAuth } from '../auth/AuthContext'
import AccountPage from './AccountPage'

vi.mock('../api/profile.api', () => ({
  changeCurrentUserPassword: vi.fn(),
  getCurrentUserProfile: vi.fn(),
  updateCurrentUserProfile: vi.fn(),
}))

vi.mock('../api/account-deletion.api', () => ({
  requestAccountDeletion: vi.fn(),
}))

vi.mock('../auth/AuthContext', () => ({
  useAuth: vi.fn(),
}))

const profile = {
  id: '550e8400-e29b-41d4-a716-446655440000',
  firstName: 'Marie',
  lastName: 'Dupont',
  email: 'marie@example.com',
  role: 'client' as const,
}

describe('AccountPage', () => {
  const signOut = vi.fn()
  const clearLocalSession = vi.fn()

  beforeEach(() => {
    vi.mocked(useAuth).mockReturnValue({
      status: 'authenticated',
      user: { id: profile.id, role: 'client' },
      accessToken: 'access-token',
      expiresAt: Date.now() + 60_000,
      sessionError: null,
      signIn: vi.fn(),
      refreshSession: vi.fn(),
      signOut,
      clearLocalSession,
    })
    vi.mocked(getCurrentUserProfile).mockResolvedValue(profile)
    vi.mocked(updateCurrentUserProfile).mockResolvedValue(profile)
    vi.mocked(changeCurrentUserPassword).mockResolvedValue(undefined)
    vi.mocked(requestAccountDeletion).mockResolvedValue({
      scheduledFor: '2026-10-24T08:00:00.000Z',
    })
    signOut.mockReset()
    signOut.mockResolvedValue(undefined)
    clearLocalSession.mockReset()
  })

  function renderPage() {
    return render(
      <MemoryRouter>
        <AccountPage role="client" />
      </MemoryRouter>,
    )
  }

  it('loads and prefills the personal information form', async () => {
    renderPage()

    expect(await screen.findByLabelText('Prénom')).toHaveValue('Marie')
    expect(screen.getByLabelText('Nom')).toHaveValue('Dupont')
    expect(screen.getByLabelText('Adresse e-mail')).toHaveValue(
      'marie@example.com',
    )
    expect(getCurrentUserProfile).toHaveBeenCalledWith(
      expect.objectContaining({ accessToken: 'access-token' }),
    )
  })

  it('normalizes and submits only modified profile fields', async () => {
    const user = userEvent.setup()
    vi.mocked(updateCurrentUserProfile).mockResolvedValue({
      ...profile,
      email: 'jeanne@example.com',
    })
    renderPage()

    const email = await screen.findByLabelText('Adresse e-mail')
    await user.clear(email)
    await user.type(email, '  JEANNE@EXAMPLE.COM  ')
    await user.click(screen.getByRole('button', { name: 'Enregistrer' }))

    await waitFor(() =>
      expect(updateCurrentUserProfile).toHaveBeenCalledWith({
        accessToken: 'access-token',
        changes: { email: 'jeanne@example.com' },
      }),
    )
    expect(
      await screen.findByText(
        'Vos informations personnelles ont été mises à jour.',
      ),
    ).toBeInTheDocument()
  })

  it('changes the password and clears the local session', async () => {
    const user = userEvent.setup()
    renderPage()

    await screen.findByLabelText('Mot de passe actuel')
    await user.type(
      screen.getByLabelText('Mot de passe actuel'),
      'old-password',
    )
    await user.type(
      screen.getByLabelText('Nouveau mot de passe'),
      'new-password',
    )
    await user.type(
      screen.getByLabelText('Confirmer le nouveau mot de passe'),
      'new-password',
    )
    await user.click(
      screen.getByRole('button', { name: 'Changer le mot de passe' }),
    )

    await waitFor(() =>
      expect(changeCurrentUserPassword).toHaveBeenCalledWith({
        accessToken: 'access-token',
        request: {
          current_password: 'old-password',
          new_password: 'new-password',
        },
      }),
    )
    await waitFor(() => expect(signOut).toHaveBeenCalledTimes(1))
  })

  it('confirms account deletion with the current password and clears local credentials', async () => {
    const user = userEvent.setup()
    renderPage()

    await screen.findByRole('heading', { name: 'Zone sensible' })
    await user.click(
      screen.getByRole('button', { name: 'Supprimer mon compte' }),
    )

    const dialog = screen.getByRole('alertdialog')
    await user.click(
      within(dialog).getByRole('button', { name: 'Supprimer mon compte' }),
    )
    expect(
      within(dialog).getByText(
        'Le mot de passe doit contenir entre 8 et 72 octets.',
      ),
    ).toBeInTheDocument()
    expect(requestAccountDeletion).not.toHaveBeenCalled()

    await user.type(
      within(dialog).getByLabelText('Confirmez avec votre mot de passe actuel'),
      'current-password',
    )
    await user.click(
      within(dialog).getByRole('button', { name: 'Supprimer mon compte' }),
    )

    await waitFor(() =>
      expect(requestAccountDeletion).toHaveBeenCalledWith({
        accessToken: 'access-token',
        currentPassword: 'current-password',
      }),
    )
    expect(clearLocalSession).toHaveBeenCalledTimes(1)
  })
})
