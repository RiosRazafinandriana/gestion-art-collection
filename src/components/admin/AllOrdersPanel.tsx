import { useEffect, useRef, useState } from 'react'
import { getAdminOrders } from '../../api/orders.api'
import type { AdminOrderSummary, OrderStatusCounts } from '../../types/order'
import OrdersFilters from './OrdersFilters'
import OrderTabs, { type OrdersTab } from './OrderTabs'
import OrdersTable, { type OrderSortDirection } from './OrdersTable'

type OrdersLoadStatus = 'loading' | 'ready' | 'error'

interface OrdersState {
  status: OrdersLoadStatus
  orders: AdminOrderSummary[]
  total?: number
  statusCounts?: OrderStatusCounts
}

interface AllOrdersPanelProps {
  accessToken: string | null
}

const initialOrdersState: OrdersState = {
  status: 'loading',
  orders: [],
}

function isAbortError(error: unknown): boolean {
  return error instanceof Error && error.name === 'AbortError'
}

function AllOrdersPanel({ accessToken }: AllOrdersPanelProps) {
  const [ordersState, setOrdersState] = useState<OrdersState>(initialOrdersState)
  const [query, setQuery] = useState('')
  const [debouncedQuery, setDebouncedQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState<OrdersTab>('all')
  const [sortDirection, setSortDirection] = useState<OrderSortDirection>('descending')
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
      setOrdersState(initialOrdersState)
      return
    }

    const controller = new AbortController()
    let active = true

    setOrdersState((currentState) => ({
      status: 'loading',
      orders: [],
      total: currentState.total,
      statusCounts: currentState.statusCounts,
    }))

    void getAdminOrders({
      accessToken,
      page: currentPage,
      pageSize: rowsPerPage,
      statuses: statusFilter === 'all' ? undefined : [statusFilter],
      search: debouncedQuery || undefined,
      sortBy: 'created_at',
      sortOrder: sortDirection === 'ascending' ? 'asc' : 'desc',
      signal: controller.signal,
    })
      .then((response) => {
        if (!active || controller.signal.aborted || requestId !== requestIdRef.current) {
          return
        }

        const lastPage = Math.max(1, Math.ceil(response.total / rowsPerPage))

        if (currentPage > lastPage) {
          setOrdersState({
            status: 'loading',
            orders: [],
            total: response.total,
            statusCounts: response.statusCounts,
          })
          setCurrentPage(lastPage)
          return
        }

        setOrdersState({
          status: 'ready',
          orders: response.orders,
          total: response.total,
          statusCounts: response.statusCounts,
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

        setOrdersState((currentState) => ({
          status: 'error',
          orders: [],
          statusCounts: currentState.statusCounts,
        }))
      })

    return () => {
      active = false
      controller.abort()
    }
  }, [accessToken, currentPage, debouncedQuery, reloadVersion, rowsPerPage, sortDirection, statusFilter])

  const total = ordersState.total ?? 0
  const totalPages = Math.max(1, Math.ceil(total / rowsPerPage))

  const changeStatus = (status: OrdersTab) => {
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
    setSortDirection('descending')
    setCurrentPage(1)
  }

  return (
    <>
      <OrderTabs
        activeTab={statusFilter}
        counts={ordersState.statusCounts}
        onTabChange={changeStatus}
      />
      <section
        id="all-orders-panel"
        role="tabpanel"
        aria-labelledby={`orders-${statusFilter.replace('_', '-')}-tab`}
      >
        <OrdersFilters
          query={query}
          status={statusFilter}
          onQueryChange={setQuery}
          onStatusChange={changeStatus}
          onReset={resetFilters}
        />
        <OrdersTable
          orders={ordersState.orders}
          resultCount={total}
          currentPage={currentPage}
          totalPages={totalPages}
          rowsPerPage={rowsPerPage}
          sortDirection={sortDirection}
          onSort={changeSort}
          onPageChange={setCurrentPage}
          onRowsPerPageChange={changeRowsPerPage}
          isLoading={ordersState.status === 'loading'}
          hasError={ordersState.status === 'error'}
          onRetry={() => setReloadVersion((currentVersion) => currentVersion + 1)}
        />
      </section>
    </>
  )
}

export default AllOrdersPanel
