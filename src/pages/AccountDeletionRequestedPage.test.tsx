import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import AccountDeletionRequestedPage from './AccountDeletionRequestedPage'

describe('AccountDeletionRequestedPage', () => {
  it('shows the schedule and provides the cancellation route', async () => {
    const user = userEvent.setup()
    render(
      <MemoryRouter
        initialEntries={[
          {
            pathname: '/client/account-deletion-requested',
            state: {
              scheduledFor: '2026-10-24T08:00:00.000Z',
              email: 'client@example.com',
            },
          },
        ]}
      >
        <Routes>
          <Route
            path="/client/account-deletion-requested"
            element={<AccountDeletionRequestedPage portal="client" />}
          />
          <Route
            path="/client/cancel-account-deletion"
            element={<p>Formulaire d’annulation</p>}
          />
        </Routes>
      </MemoryRouter>,
    )

    expect(screen.getByText(/24 octobre 2026/)).toBeInTheDocument()
    await user.click(
      screen.getByRole('button', { name: 'Annuler la suppression' }),
    )
    expect(screen.getByText('Formulaire d’annulation')).toBeInTheDocument()
  })
})
