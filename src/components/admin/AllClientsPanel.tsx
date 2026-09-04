import { useEffect, useRef, useState } from 'react'
import {
  getClientsByStatus,
  InvalidClientsResponseError,
} from '../../api/users.api'
import type { ClientStatus, ClientSummary } from '../../types/client'
import AllClientsFilters, { type ClientStatusFilter } from './AllClientsFilters'
import AllClientsTable, {
  type ClientSort,
  type ClientSortKey,
} from './AllClientsTable'

type ClientsLoadStatus = 'loading' | 'ready' | 'error'

interface ClientsState {
  status: ClientsLoadStatus
  clients: ClientSummary[]
  total?: number
}

interface AllClientsPanelProps {
  accessToken: string | null
}

const initialClientsState: ClientsState = {
  status: 'loading',
  clients: [],
}

const defaultSort: ClientSort = {
  key: 'createdAt',
  direction: 'descending',
}

function isAbortError(error: unknown): boolean {
  return error instanceof Error && error.name === 'AbortError'
}

function AllClientsPanel({ accessToken }: AllClientsPanelProps) {
  const [clientsState, setClientsState] = useState<ClientsState>(initialClientsState)
  const [query, setQuery] = useState('')
  const [debouncedQuery, setDebouncedQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState<ClientStatusFilter>('all')
  const [sort, setSort] = useState<ClientSort>(defaultSort)
  const [currentPage, setCurrentPage] = useState(1)
  const [rowsPerPage, setRowsPerPage] = useState(10)
  const [reloadVersion, setReloadVersion] = useState(0)
  const requestIdRef = useRef(0)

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
      sortBy: sort.key === 'name' ? 'name' : 'created_at',
      sortOrder: sort.direction === 'ascending' ? 'asc' : 'desc',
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
  }, [accessToken, currentPage, debouncedQuery, reloadVersion, rowsPerPage, sort, statusFilter])

  const total = clientsState.total ?? 0
  const totalPages = Math.max(1, Math.ceil(total / rowsPerPage))

  const changeStatus = (status: ClientStatusFilter) => {
    setStatusFilter(status)
    setCurrentPage(1)
  }

  const changeSort = (key: ClientSortKey) => {
    setSort((currentSort) => ({
      key,
      direction: currentSort.key === key
        ? currentSort.direction === 'ascending' ? 'descending' : 'ascending'
        : key === 'name' ? 'ascending' : 'descending',
    }))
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
    setSort(defaultSort)
    setCurrentPage(1)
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
      <AllClientsTable
        clients={clientsState.clients}
        resultCount={total}
        currentPage={currentPage}
        totalPages={totalPages}
        rowsPerPage={rowsPerPage}
        sort={sort}
        onSort={changeSort}
        onPageChange={setCurrentPage}
        onRowsPerPageChange={changeRowsPerPage}
        isLoading={clientsState.status === 'loading'}
        hasError={clientsState.status === 'error'}
        onRetry={() => setReloadVersion((currentVersion) => currentVersion + 1)}
      />
    </>
  )
}

export default AllClientsPanel
