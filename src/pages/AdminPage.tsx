import { useEffect, useRef, useState } from 'react'
import { ApiError } from '../api/http'
import {
  getPendingRegistrationRequests,
  processRegistrationDecision,
  type RegistrationDecisionStatus,
} from '../api/users.api'
import { useAuth } from '../auth/AuthContext'
import AdminLayout from '../components/admin/AdminLayout'
import AdminPageHeader from '../components/admin/AdminPageHeader'
import ClientTabs from '../components/admin/ClientTabs'
import PendingRequestsNotice from '../components/admin/PendingRequestsNotice'
import RegistrationRequestsTable from '../components/admin/RegistrationRequestsTable'
import type { RegistrationRequest } from '../types/registration-request'

type RequestsLoadStatus = 'loading' | 'ready' | 'error'

interface RequestsState {
  status: RequestsLoadStatus
  requests: RegistrationRequest[]
  total?: number
}

interface DecisionInProgress {
  requestId: string
  status: RegistrationDecisionStatus
}

interface DecisionFeedback {
  kind: 'success' | 'error'
  message: string
}

const initialRequestsState: RequestsState = {
  status: 'loading',
  requests: [],
}

function isAbortError(error: unknown): boolean {
  return error instanceof Error && error.name === 'AbortError'
}

function getDecisionErrorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    switch (error.status) {
      case 400:
        return 'La demande de décision est invalide. Vérifiez les informations puis réessayez.'
      case 401:
        return 'Votre session a expiré. Reconnectez-vous puis réessayez.'
      case 403:
        return 'Vous n’avez pas l’autorisation de traiter cette demande.'
      case 404:
        return 'Cette demande n’existe plus. Rechargez la liste pour afficher les demandes actuelles.'
      case 409:
        return 'Cette demande a déjà été traitée. Rechargez la liste pour afficher son état actuel.'
      default:
        return error.status >= 500
          ? 'Le serveur n’a pas pu traiter la demande. Veuillez réessayer dans quelques instants.'
          : error.message
    }
  }

  return 'Impossible de contacter le serveur. Vérifiez votre connexion puis réessayez.'
}

function getRequestFullName(request: RegistrationRequest): string {
  return `${request.firstName} ${request.lastName}`
}

function AdminPage() {
  const { accessToken } = useAuth()
  const [requestsState, setRequestsState] = useState<RequestsState>(initialRequestsState)
  const [currentPage, setCurrentPage] = useState(1)
  const [rowsPerPage, setRowsPerPage] = useState(10)
  const [reloadVersion, setReloadVersion] = useState(0)
  const [decisionInProgress, setDecisionInProgress] = useState<DecisionInProgress | null>(null)
  const [decisionFeedback, setDecisionFeedback] = useState<DecisionFeedback | null>(null)
  const requestIdRef = useRef(0)
  const decisionInFlightRef = useRef(false)
  const decisionFeedbackRef = useRef<HTMLParagraphElement>(null)
  const shouldFocusDecisionFeedbackRef = useRef(false)

  useEffect(() => {
    const requestId = ++requestIdRef.current

    if (!accessToken) {
      setRequestsState(initialRequestsState)
      return
    }

    const controller = new AbortController()
    let active = true

    setRequestsState((currentState) => ({
      status: 'loading',
      requests: [],
      total: currentState.total,
    }))

    void getPendingRegistrationRequests({
      accessToken,
      page: currentPage,
      pageSize: rowsPerPage,
      signal: controller.signal,
    })
      .then((response) => {
        if (!active || controller.signal.aborted || requestId !== requestIdRef.current) {
          return
        }

        const lastPage = Math.max(1, Math.ceil(response.total / rowsPerPage))

        if (currentPage > lastPage) {
          setRequestsState({
            status: 'loading',
            requests: [],
            total: response.total,
          })
          setCurrentPage(lastPage)
          return
        }

        setRequestsState({
          status: 'ready',
          requests: response.requests,
          total: response.total,
        })
      })
      .catch((error: unknown) => {
        if (
          !active ||
          controller.signal.aborted ||
          requestId !== requestIdRef.current ||
          isAbortError(error)
        ) {
          return
        }

        setRequestsState({
          status: 'error',
          requests: [],
        })
      })

    return () => {
      active = false
      controller.abort()
    }
  }, [accessToken, currentPage, reloadVersion, rowsPerPage])

  useEffect(() => {
    if (
      !shouldFocusDecisionFeedbackRef.current
      || decisionFeedback?.kind !== 'success'
    ) {
      return
    }

    shouldFocusDecisionFeedbackRef.current = false
    decisionFeedbackRef.current?.focus()
  }, [decisionFeedback])

  const total = requestsState.total ?? 0
  const totalPages = Math.max(1, Math.ceil(total / rowsPerPage))

  const changeRowsPerPage = (nextRowsPerPage: number) => {
    setRowsPerPage(nextRowsPerPage)
    setCurrentPage(1)
  }

  const retryLoading = () => {
    setReloadVersion((currentVersion) => currentVersion + 1)
  }

  const processDecision = async (
    request: RegistrationRequest,
    status: RegistrationDecisionStatus,
  ): Promise<void> => {
    if (decisionInFlightRef.current) {
      return
    }

    const fullName = getRequestFullName(request)

    if (
      status === 'rejected'
      && !window.confirm(
        `Refuser la demande de ${fullName} ?\n\nCette action ne pourra pas être annulée depuis cette page.`,
      )
    ) {
      return
    }

    if (!accessToken) {
      setDecisionFeedback({
        kind: 'error',
        message: 'Votre session n’est plus disponible. Reconnectez-vous puis réessayez.',
      })
      return
    }

    decisionInFlightRef.current = true
    shouldFocusDecisionFeedbackRef.current = false
    setDecisionFeedback(null)
    setDecisionInProgress({ requestId: request.id, status })

    try {
      await processRegistrationDecision({
        accessToken,
        userId: request.id,
        status,
      })

      const nextTotal = Math.max(0, (requestsState.total ?? 0) - 1)
      const nextLastPage = Math.max(1, Math.ceil(nextTotal / rowsPerPage))
      const nextPage = Math.min(currentPage, nextLastPage)
      const actionLabel = status === 'active' ? 'validée' : 'refusée'

      shouldFocusDecisionFeedbackRef.current = true
      setDecisionFeedback({
        kind: 'success',
        message: `La demande de ${fullName} a été ${actionLabel}.`,
      })
      setRequestsState({
        status: 'loading',
        requests: [],
        total: nextTotal,
      })

      if (nextPage === currentPage) {
        setReloadVersion((currentVersion) => currentVersion + 1)
      } else {
        setCurrentPage(nextPage)
      }
    } catch (error: unknown) {
      shouldFocusDecisionFeedbackRef.current = false
      setDecisionFeedback({
        kind: 'error',
        message: getDecisionErrorMessage(error),
      })
    } finally {
      decisionInFlightRef.current = false
      setDecisionInProgress(null)
    }
  }

  const approveRequest = (request: RegistrationRequest) => {
    void processDecision(request, 'active')
  }

  const rejectRequest = (request: RegistrationRequest) => {
    void processDecision(request, 'rejected')
  }

  return (
    <AdminLayout>
      <div className="admin-page" aria-labelledby="admin-clients-title">
        <AdminPageHeader />
        <ClientTabs pendingCount={requestsState.total} />

        <section
          id="registration-requests-panel"
          role="tabpanel"
          aria-labelledby="registration-requests-tab"
        >
          {requestsState.total !== undefined && (
            <PendingRequestsNotice pendingCount={requestsState.total} />
          )}
          {decisionFeedback && (
            <p
              ref={decisionFeedbackRef}
              className={`admin-decision-feedback admin-decision-feedback--${decisionFeedback.kind}`}
              role={decisionFeedback.kind === 'error' ? 'alert' : 'status'}
              aria-live={decisionFeedback.kind === 'error' ? 'assertive' : 'polite'}
              tabIndex={-1}
            >
              {decisionFeedback.message}
            </p>
          )}
          <RegistrationRequestsTable
            requests={requestsState.requests}
            resultCount={total}
            currentPage={currentPage}
            totalPages={totalPages}
            rowsPerPage={rowsPerPage}
            onPageChange={setCurrentPage}
            onRowsPerPageChange={changeRowsPerPage}
            isLoading={requestsState.status === 'loading'}
            hasError={requestsState.status === 'error'}
            onRetry={retryLoading}
            onApprove={approveRequest}
            onReject={rejectRequest}
            processingRequest={decisionInProgress}
          />
        </section>
      </div>
    </AdminLayout>
  )
}

export default AdminPage
