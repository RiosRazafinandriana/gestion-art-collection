import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { cancelAccountDeletion } from '../api/account-deletion.api'
import { ApiError } from '../api/http'
import CancelAccountDeletionPage from './CancelAccountDeletionPage'

vi.mock('../api/account-deletion.api', () => ({
  cancelAccountDeletion: vi.fn(),
}))

describe('CancelAccountDeletionPage', () => {
  beforeEach(() => {
    vi.mocked(cancelAccountDeletion).mockReset()
    vi.mocked(cancelAccountDeletion).mockResolvedValue(undefined)
  })

  function renderPage() {
    return render(
      <MemoryRouter
        initialEntries={[
          {
            pathname: '/client/cancel-account-deletion',
            state: { email: 'client@example.com' },
          },
        ]}
      >
        <CancelAccountDeletionPage portal="client" />
      </MemoryRouter>,
    )
  }

  it('restores a pending account with its credentials', async () => {
    const user = userEvent.setup()
    renderPage()

    expect(screen.getByLabelText('Email')).toHaveValue('client@example.com')
    await user.type(screen.getByLabelText('Mot de passe'), 'current-password')
    await user.click(
      screen.getByRole('button', { name: 'Réactiver mon compte' }),
    )

    await waitFor(() =>
      expect(cancelAccountDeletion).toHaveBeenCalledWith({
        email: 'client@example.com',
        password: 'current-password',
      }),
    )
    expect(
      await screen.findByText(
        'Votre compte a été réactivé. Vous pouvez maintenant vous reconnecter.',
      ),
    ).toBeInTheDocument()
  })

  it('keeps authentication failures deliberately generic', async () => {
    const user = userEvent.setup()
    vi.mocked(cancelAccountDeletion).mockRejectedValue(
      new ApiError(401, 'Unauthorized', [], null),
    )
    renderPage()

    await user.type(screen.getByLabelText('Mot de passe'), 'wrong-password')
    await user.click(
      screen.getByRole('button', { name: 'Réactiver mon compte' }),
    )

    expect(
      await screen.findByText(
        'Les informations saisies ne permettent pas d’annuler cette suppression.',
      ),
    ).toBeInTheDocument()
  })
})
