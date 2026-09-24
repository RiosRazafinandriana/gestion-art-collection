import { useEffect, useRef, useState } from 'react'
import { ApiError } from '../../api/http'
import {
  getClientsByStatus,
  InvalidClientsResponseError,
  suspendClient,
} from '../../api/users.api'
import type { ClientStatus, ClientSummary } from '../../types/client'
import AllClientsFilters, { type ClientStatusFilter } from './AllClientsFilters'
import AllClientsTable, {
  type AllClientsTableHandle,
  type ClientSortDirection,
} from './AllClientsTable'
import ClientProfileDialog from './ClientProfileDialog'
import ClientSuspensionDialog from './ClientSuspensionDialog'

type ClientsLoadStatus = 'loading' | 'ready' | 'error'

interface ClientsState {
  status: ClientsLoadStatus
  clients: ClientSummary[]
  total?: number
}

interface AllClientsPanelProps {
  accessToken: string | null
}

interface SuspensionFeedback {
  kind: 'error' | 'success'
  message: string
}

const initialClientsState: ClientsState = {
  status: 'loading',
  clients: [],
}

const defaultSortDirection: ClientSortDirection = 'descending'

function isAbortError(error: unknown): boolean {
  return error instanceof Error && error.name === 'AbortError'
}

function getSuspensionErrorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    switch (error.status) {
      case 400:
        return 'La demande de suspension est invalide. Veuillez réessayer.'
      case 401:
        return 'Votre session a expiré. Reconnectez-vous puis réessayez.'
      case 403:
        return 'Vous n’avez pas l’autorisation de suspendre ce compte.'
      case 404:
        return 'Ce client n’existe plus. La liste va être actualisée.'
      case 409:
        return 'Ce compte ne peut plus être suspendu dans son état actuel. La liste va être actualisée.'
      default:
        return error.status >= 500
          ? 'Le serveur n’a pas pu suspendre ce compte. Veuillez réessayer dans quelques instants.'
          : error.message
    }
  }

  return 'Impossible de contacter le serveur. Vérifiez votre connexion puis réessayez.'
}

function getClientFullName(client: ClientSummary): string {
  return `${client.firstName} ${client.lastName}`
}

function AllClientsPanel({ accessToken }: AllClientsPanelProps) {
  const [clientsState, setClientsState] = useState<ClientsState>(initialClientsState)
  const [query, setQuery] = useState('')
  const [debouncedQuery, setDebouncedQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState<ClientStatusFilter>('all')
  const [sortDirection, setSortDirection] = useState<ClientSortDirection>(defaultSortDirection)
  const [currentPage, setCurrentPage] = useState(1)
  const [rowsPerPage, setRowsPerPage] = useState(10)
  const [reloadVersion, setReloadVersion] = useState(0)
  const [clientToView, setClientToView] = useState<ClientSummary | null>(null)
  const [clientToSuspend, setClientToSuspend] = useState<ClientSummary | null>(null)
  const [suspendingClientId, setSuspendingClientId] = useState<string | null>(null)
  const [suspensionFeedback, setSuspensionFeedback] = useState<SuspensionFeedback | null>(null)
  const requestIdRef = useRef(0)
  const suspensionInFlightRef = useRef(false)
  const profileTriggerRef = useRef<HTMLButtonElement | null>(null)
  const suspensionTriggerRef = useRef<HTMLButtonElement | null>(null)
  const suspensionFeedbackRef = useRef<HTMLParagraphElement>(null)
  const clientsTableRef = useRef<AllClientsTableHandle>(null)

  useEffect(() => {
    const timeout = window.setTimeout(() => {
      setDebouncedQuery(query.trim())
      setCurrentPage(1)
    }, 300)

    return () => window.clearTimeout(timeout)
  }, [query])

  useEffect(() => {
    const requestId = ++requestIdRef.current

    if (!accessToken) {
      setClientsState(initialClientsState)
      return
    }

    const controller = new AbortController()
    let active = true
    const statuses: readonly ClientStatus[] = statusFilter === 'all'
      ? ['active', 'suspended']
      : [statusFilter]

    setClientsState((currentState) => ({
      status: 'loading',
      clients: [],
      total: currentState.total,
    }))

    void getClientsByStatus({
      accessToken,
      statuses,
      search: debouncedQuery || undefined,
      page: currentPage,
      pageSize: rowsPerPage,
      sortBy: 'created_at',
      sortOrder: sortDirection === 'ascending' ? 'asc' : 'desc',
      signal: controller.signal,
    })
      .then((response) => {
        if (!active || controller.signal.aborted || requestId !== requestIdRef.current) {
          return
        }

        if (response.clients.some((client) => client.status !== 'active' && client.status !== 'suspended')) {
          throw new InvalidClientsResponseError()
        }

        const lastPage = Math.max(1, Math.ceil(response.total / rowsPerPage))

        if (currentPage > lastPage) {
          setClientsState({
            status: 'loading',
            clients: [],
            total: response.total,
          })
          setCurrentPage(lastPage)
          return
        }

        setClientsState({
          status: 'ready',
          clients: response.clients,
          total: response.total,
        })
      })
      .catch((error: unknown) => {
        if (
          !active
          || controller.signal.aborted
          || requestId !== requestIdRef.current
          || isAbortError(error)
        ) {
          return
        }

        setClientsState({
          status: 'error',
          clients: [],
        })
      })

    return () => {
      active = false
      controller.abort()
    }
  }, [accessToken, currentPage, debouncedQuery, reloadVersion, rowsPerPage, sortDirection, statusFilter])

  useEffect(() => {
    if (!suspensionFeedback) {
      return
    }

    window.requestAnimationFrame(() => suspensionFeedbackRef.current?.focus())
  }, [suspensionFeedback])

  const total = clientsState.total ?? 0
  const totalPages = Math.max(1, Math.ceil(total / rowsPerPage))

  const changeStatus = (status: ClientStatusFilter) => {
    setStatusFilter(status)
    setCurrentPage(1)
  }

  const changeSort = () => {
    setSortDirection((currentDirection) => (
      currentDirection === 'ascending' ? 'descending' : 'ascending'
    ))
    setCurrentPage(1)
  }

  const changeRowsPerPage = (nextRowsPerPage: number) => {
    setRowsPerPage(nextRowsPerPage)
    setCurrentPage(1)
  }

  const resetFilters = () => {
    setQuery('')
    setDebouncedQuery('')
    setStatusFilter('all')
    setSortDirection(defaultSortDirection)
    setCurrentPage(1)
  }

  const viewProfile = (client: ClientSummary, trigger: HTMLButtonElement) => {
    profileTriggerRef.current = trigger
    setClientToView(client)
  }

  const closeProfile = () => {
    const trigger = profileTriggerRef.current
    profileTriggerRef.current = null
    setClientToView(null)
    window.requestAnimationFrame(() => {
      if (trigger?.isConnected) {
        trigger.focus()
      } else {
        clientsTableRef.current?.focusSummary()
      }
    })
  }

  const requestSuspension = (client: ClientSummary, trigger: HTMLButtonElement) => {
    if (suspensionInFlightRef.current || client.status !== 'active') {
      return
    }

    suspensionTriggerRef.current = trigger
    setSuspensionFeedback(null)
    setClientToSuspend(client)
  }

  const cancelSuspension = () => {
    if (suspensionInFlightRef.current) {
      return
    }

    const trigger = suspensionTriggerRef.current
    suspensionTriggerRef.current = null
    setClientToSuspend(null)
    window.requestAnimationFrame(() => {
      if (trigger?.isConnected) {
        trigger.focus()
      } else {
        clientsTableRef.current?.focusSummary()
      }
    })
  }

  const confirmSuspension = async (): Promise<void> => {
    if (suspensionInFlightRef.current || !clientToSuspend) {
      return
    }

    if (!accessToken) {
      suspensionTriggerRef.current = null
      setClientToSuspend(null)
      setSuspensionFeedback({
        kind: 'error',
        message: 'Votre session n’est plus disponible. Reconnectez-vous puis réessayez.',
      })
      return
    }

    const client = clientToSuspend
    const fullName = getClientFullName(client)

    suspensionInFlightRef.current = true
    setSuspendingClientId(client.id)
    setSuspensionFeedback(null)

    try {
      await suspendClient({
        accessToken,
        clientId: client.id,
      })

      suspensionTriggerRef.current = null
      setClientToSuspend(null)
      setSuspensionFeedback({
        kind: 'success',
        message: `Le compte de ${fullName} a bien été suspendu.`,
      })
      setReloadVersion((currentVersion) => currentVersion + 1)
    } catch (error: unknown) {
      suspensionTriggerRef.current = null
      setClientToSuspend(null)
      setSuspensionFeedback({
        kind: 'error',
        message: getSuspensionErrorMessage(error),
      })

      if (
        error instanceof ApiError
        && (error.status === 404 || error.status === 409)
      ) {
        setReloadVersion((currentVersion) => currentVersion + 1)
      }
    } finally {
      suspensionInFlightRef.current = false
      setSuspendingClientId(null)
    }
  }

  return (
    <>
      <AllClientsFilters
        query={query}
        status={statusFilter}
        onQueryChange={setQuery}
        onStatusChange={changeStatus}
        onReset={resetFilters}
      />
      {suspensionFeedback && (
        <p
          ref={suspensionFeedbackRef}
          className={`admin-decision-feedback admin-decision-feedback--${suspensionFeedback.kind}`}
          role={suspensionFeedback.kind === 'error' ? 'alert' : 'status'}
          aria-live={suspensionFeedback.kind === 'error' ? 'assertive' : 'polite'}
          tabIndex={-1}
        >
          {suspensionFeedback.message}
        </p>
      )}
      <AllClientsTable
        ref={clientsTableRef}
        clients={clientsState.clients}
        resultCount={total}
        currentPage={currentPage}
        totalPages={totalPages}
        rowsPerPage={rowsPerPage}
        sortDirection={sortDirection}
        onSort={changeSort}
        onViewProfile={viewProfile}
        onSuspend={requestSuspension}
        onPageChange={setCurrentPage}
        onRowsPerPageChange={changeRowsPerPage}
        isLoading={clientsState.status === 'loading'}
        hasError={clientsState.status === 'error'}
        suspendingClientId={suspendingClientId}
        onRetry={() => setReloadVersion((currentVersion) => currentVersion + 1)}
      />
      {clientToView && (
        <ClientProfileDialog client={clientToView} onClose={closeProfile} />
      )}
      {clientToSuspend && (
        <ClientSuspensionDialog
          fullName={getClientFullName(clientToSuspend)}
          isProcessing={suspendingClientId === clientToSuspend.id}
          onCancel={cancelSuspension}
          onConfirm={() => { void confirmSuspension() }}
        />
      )}
    </>
  )
}

export default AllClientsPanel
