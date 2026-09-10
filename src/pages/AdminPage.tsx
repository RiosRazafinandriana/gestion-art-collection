import { useEffect, useRef, useState } from 'react'
import { ApiError } from '../api/http'
import {
  getPendingRegistrationRequests,
  processRegistrationDecision,
  type RegistrationDecisionStatus,
} from '../api/users.api'
import { useAuth } from '../auth/AuthContext'
import AllClientsPanel from '../components/admin/AllClientsPanel'
import AdminDecisionDialog from '../components/admin/AdminDecisionDialog'
import AdminLayout from '../components/admin/AdminLayout'
import AdminPageHeader from '../components/admin/AdminPageHeader'
import ClientTabs, { type ClientsTab } from '../components/admin/ClientTabs'
import PendingRequestsNotice from '../components/admin/PendingRequestsNotice'
import RegistrationRequestsTable, {
  type RegistrationRequestsTableHandle,
  type SortDirection,
} from '../components/admin/RegistrationRequestsTable'
import RegistrationRequestDetailsDialog from '../components/admin/RegistrationRequestDetailsDialog'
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

type DecisionDialogState =
  | {
      kind: 'confirm-rejection' | 'confirm-approval'
      request: RegistrationRequest
    }
  | {
      kind: 'success'
      fullName: string
      status: RegistrationDecisionStatus
    }
  | null

const initialRequestsState: RequestsState = {
  status: 'loading',
  requests: [],
}

const defaultRequestsSortDirection: SortDirection = 'descending'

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
  const [activeTab, setActiveTab] = useState<ClientsTab>('all-clients')
  const [requestsState, setRequestsState] = useState<RequestsState>(initialRequestsState)
  const [currentPage, setCurrentPage] = useState(1)
  const [rowsPerPage, setRowsPerPage] = useState(10)
  const [requestsSortDirection, setRequestsSortDirection] = useState<SortDirection>(
    defaultRequestsSortDirection,
  )
  const [reloadVersion, setReloadVersion] = useState(0)
  const [decisionInProgress, setDecisionInProgress] = useState<DecisionInProgress | null>(null)
  const [decisionDialog, setDecisionDialog] = useState<DecisionDialogState>(null)
  const [requestToView, setRequestToView] = useState<RegistrationRequest | null>(null)
  const [decisionError, setDecisionError] = useState<string | null>(null)
  const requestIdRef = useRef(0)
  const decisionInFlightRef = useRef(false)
  const decisionErrorRef = useRef<HTMLParagraphElement>(null)
  const decisionTriggerRef = useRef<HTMLButtonElement | null>(null)
  const detailsTriggerRef = useRef<HTMLButtonElement | null>(null)
  const requestsTableRef = useRef<RegistrationRequestsTableHandle>(null)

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
      sortBy: 'created_at',
      sortOrder: requestsSortDirection === 'ascending' ? 'asc' : 'desc',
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
  }, [accessToken, currentPage, reloadVersion, requestsSortDirection, rowsPerPage])

  useEffect(() => {
    if (!decisionError) {
      return
    }

    window.requestAnimationFrame(() => decisionErrorRef.current?.focus())
  }, [decisionError])

  const total = requestsState.total ?? 0
  const totalPages = Math.max(1, Math.ceil(total / rowsPerPage))

  const changeRowsPerPage = (nextRowsPerPage: number) => {
    setRowsPerPage(nextRowsPerPage)
    setCurrentPage(1)
  }

  const changeRequestsSort = () => {
    if (decisionInFlightRef.current) {
      return
    }

    setRequestsSortDirection((currentDirection) => (
      currentDirection === 'ascending' ? 'descending' : 'ascending'
    ))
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

    if (!accessToken) {
      decisionTriggerRef.current = null
      setDecisionDialog(null)
      setDecisionError('Votre session n’est plus disponible. Reconnectez-vous puis réessayez.')
      return
    }

    const fullName = getRequestFullName(request)

    decisionInFlightRef.current = true
    setDecisionError(null)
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

      decisionTriggerRef.current = null
      setDecisionDialog({ kind: 'success', fullName, status })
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
      decisionTriggerRef.current = null
      setDecisionDialog(null)
      setDecisionError(getDecisionErrorMessage(error))
    } finally {
      decisionInFlightRef.current = false
      setDecisionInProgress(null)
    }
  }

  const approveRequest = (request: RegistrationRequest, trigger: HTMLButtonElement) => {
    if (decisionInFlightRef.current) {
      return
    }

    decisionTriggerRef.current = trigger
    setDecisionError(null)
    setDecisionDialog({ kind: 'confirm-approval', request })
  }

  const rejectRequest = (request: RegistrationRequest, trigger: HTMLButtonElement) => {
    if (decisionInFlightRef.current) {
      return
    }

    decisionTriggerRef.current = trigger
    setDecisionError(null)
    setDecisionDialog({ kind: 'confirm-rejection', request })
  }

  const cancelDecision = () => {
    if (decisionInFlightRef.current) {
      return
    }

    const trigger = decisionTriggerRef.current
    decisionTriggerRef.current = null
    setDecisionDialog(null)
    window.requestAnimationFrame(() => {
      if (trigger?.isConnected) {
        trigger.focus()
      } else {
        requestsTableRef.current?.focusSummary()
      }
    })
  }

  const confirmDecision = () => {
    if (!decisionDialog || decisionDialog.kind === 'success') {
      return
    }

    void processDecision(
      decisionDialog.request,
      decisionDialog.kind === 'confirm-approval' ? 'active' : 'rejected',
    )
  }

  const closeSuccessDialog = () => {
    setDecisionDialog(null)
    window.requestAnimationFrame(() => requestsTableRef.current?.focusSummary())
  }

  const viewRequestDetails = (
    request: RegistrationRequest,
    trigger: HTMLButtonElement,
  ) => {
    if (decisionInFlightRef.current) {
      return
    }

    detailsTriggerRef.current = trigger
    setRequestToView(request)
  }

  const closeRequestDetails = () => {
    const trigger = detailsTriggerRef.current
    detailsTriggerRef.current = null
    setRequestToView(null)
    window.requestAnimationFrame(() => {
      if (trigger?.isConnected) {
        trigger.focus()
      } else {
        requestsTableRef.current?.focusSummary()
      }
    })
  }

  return (
    <AdminLayout>
      <div className="admin-page" aria-labelledby="admin-clients-title">
        <AdminPageHeader
          title="Clients"
          subtitle="Gérez les comptes clients et traitez les demandes d’inscription."
          titleId="admin-clients-title"
        />
        <ClientTabs
          activeTab={activeTab}
          pendingCount={requestsState.total}
          onTabChange={setActiveTab}
        />

        <section
          id="all-clients-panel"
          role="tabpanel"
          aria-labelledby="all-clients-tab"
          hidden={activeTab !== 'all-clients'}
        >
          <AllClientsPanel accessToken={accessToken} />
        </section>

        <section
          id="registration-requests-panel"
          role="tabpanel"
          aria-labelledby="registration-requests-tab"
          hidden={activeTab !== 'registration-requests'}
        >
          {requestsState.total !== undefined && (
            <PendingRequestsNotice pendingCount={requestsState.total} />
          )}
          {decisionError && (
            <p
              ref={decisionErrorRef}
              className="admin-decision-feedback admin-decision-feedback--error"
              role="alert"
              aria-live="assertive"
              tabIndex={-1}
            >
              {decisionError}
            </p>
          )}
          <RegistrationRequestsTable
            ref={requestsTableRef}
            requests={requestsState.requests}
            resultCount={total}
            currentPage={currentPage}
            totalPages={totalPages}
            rowsPerPage={rowsPerPage}
            sortDirection={requestsSortDirection}
            onSort={changeRequestsSort}
            onPageChange={setCurrentPage}
            onRowsPerPageChange={changeRowsPerPage}
            isLoading={requestsState.status === 'loading'}
            hasError={requestsState.status === 'error'}
            onRetry={retryLoading}
            onApprove={approveRequest}
            onReject={rejectRequest}
            onViewDetails={viewRequestDetails}
            processingRequest={decisionInProgress}
          />
        </section>
      </div>

      {decisionDialog && decisionDialog.kind !== 'success' && (
        <AdminDecisionDialog
          kind={decisionDialog.kind}
          fullName={getRequestFullName(decisionDialog.request)}
          isProcessing={decisionInProgress?.requestId === decisionDialog.request.id
            && decisionInProgress.status === (decisionDialog.kind === 'confirm-approval' ? 'active' : 'rejected')}
          onCancel={cancelDecision}
          onConfirm={confirmDecision}
        />
      )}

      {decisionDialog?.kind === 'success' && (
        <AdminDecisionDialog
          kind="success"
          fullName={decisionDialog.fullName}
          status={decisionDialog.status}
          onClose={closeSuccessDialog}
        />
      )}

      {requestToView && (
        <RegistrationRequestDetailsDialog
          request={requestToView}
          onClose={closeRequestDetails}
        />
      )}
    </AdminLayout>
  )
}

export default AdminPage
