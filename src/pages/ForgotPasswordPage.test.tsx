import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ApiError } from '../api/http'
import { requestPasswordReset } from '../auth/auth.api'
import ForgotPasswordPage from './ForgotPasswordPage'

vi.mock('../auth/auth.api', () => ({
  requestPasswordReset: vi.fn(),
}))

function renderPage(portal: 'client' | 'representative' = 'client') {
  const path = `/${portal}/forgot-password`

  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path={path} element={<ForgotPasswordPage portal={portal} />} />
        <Route path={`/${portal}`} element={<p>Connexion {portal}</p>} />
      </Routes>
    </MemoryRouter>,
  )
}

describe('ForgotPasswordPage', () => {
  beforeEach(() => {
    vi.mocked(requestPasswordReset).mockReset()
    vi.mocked(requestPasswordReset).mockResolvedValue(undefined)
  })

  it('submits a normalized email and shows the generic success message', async () => {
    const user = userEvent.setup()
    renderPage()

    await user.type(screen.getByLabelText('Email'), '  MARIE@EXAMPLE.COM  ')
    await user.click(screen.getByRole('button', { name: 'Recevoir le lien' }))

    await waitFor(() =>
      expect(requestPasswordReset).toHaveBeenCalledWith('MARIE@EXAMPLE.COM'),
    )
    expect(
      await screen.findByText(/Si un compte actif correspond/),
    ).toBeInTheDocument()
  })

  it('returns to the matching representative login', async () => {
    const user = userEvent.setup()
    renderPage('representative')

    await user.type(screen.getByLabelText('Email'), 'ada@example.com')
    await user.click(screen.getByRole('button', { name: 'Recevoir le lien' }))
    await user.click(
      await screen.findByRole('button', { name: 'Retour à la connexion' }),
    )

    expect(screen.getByText('Connexion representative')).toBeInTheDocument()
  })

  it('shows a dedicated rate-limit error without exposing account state', async () => {
    const user = userEvent.setup()
    vi.mocked(requestPasswordReset).mockRejectedValue(
      new ApiError(429, 'Too Many Requests', [], null),
    )
    renderPage()

    await user.type(screen.getByLabelText('Email'), 'marie@example.com')
    await user.click(screen.getByRole('button', { name: 'Recevoir le lien' }))

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Trop de demandes',
    )
    expect(screen.queryByText(/aucun compte/i)).not.toBeInTheDocument()
  })
})
