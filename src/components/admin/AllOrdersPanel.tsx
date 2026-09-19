import { useEffect, useRef, useState } from 'react'
import { ApiError } from '../../api/http'
import {
  getAdminOrders,
  updateAdminOrderStatus,
  type AdminOrderDecisionStatus,
} from '../../api/orders.api'
import type { AdminOrderSummary, OrderStatus, OrderStatusCounts } from '../../types/order'
import InProgressOrdersNotice from './InProgressOrdersNotice'
import OrderDetailsDialog from './OrderDetailsDialog'
import OrderTransitionDialog from './OrderTransitionDialog'
import OrdersFilters from './OrdersFilters'
import OrderTabs, { type OrdersTab } from './OrderTabs'
import OrdersTable, {
  type OrdersTableHandle,
  type OrderSortDirection,
} from './OrdersTable'
import PendingOrdersNotice from './PendingOrdersNotice'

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

interface OrderActionInProgress {
  orderId: string
  targetStatus: AdminOrderDecisionStatus
}

interface OrderTransitionConfirmation {
  order: AdminOrderSummary
  targetStatus: AdminOrderDecisionStatus
}

const initialOrdersState: OrdersState = {
  status: 'loading',
  orders: [],
}

function isAbortError(error: unknown): boolean {
  return error instanceof Error && error.name === 'AbortError'
}

function getOrderActionErrorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    switch (error.status) {
      case 400:
        return 'La modification demandée est invalide. Rechargez la liste puis réessayez.'
      case 401:
        return 'Votre session a expiré. Reconnectez-vous puis réessayez.'
      case 403:
        return 'Vous n’avez pas l’autorisation de modifier cette commande.'
      case 404:
        return 'Cette commande n’est plus disponible. La liste va être actualisée.'
      case 409:
        return 'Le statut de cette commande a déjà changé. La liste va être actualisée.'
      default:
        return error.status >= 500
          ? 'Le serveur n’a pas pu modifier la commande. Veuillez réessayer dans quelques instants.'
          : error.message
    }
  }

  return 'Impossible de contacter le serveur. Vérifiez votre connexion puis réessayez.'
}

function updateStatusCounts(
  counts: OrderStatusCounts | undefined,
  sourceStatus: OrderStatus,
  targetStatus: AdminOrderDecisionStatus,
): OrderStatusCounts | undefined {
  if (!counts) {
    return undefined
  }

  return {
    ...counts,
    [sourceStatus]: Math.max(0, counts[sourceStatus] - 1),
    [targetStatus]: counts[targetStatus] + 1,
  }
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
  const [actionInProgress, setActionInProgress] = useState<OrderActionInProgress | null>(null)
  const [transitionToConfirm, setTransitionToConfirm] = useState<OrderTransitionConfirmation | null>(null)
  const [orderToView, setOrderToView] = useState<AdminOrderSummary | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)
  const [actionSuccess, setActionSuccess] = useState<string | null>(null)
  const requestIdRef = useRef(0)
  const actionInFlightRef = useRef(false)
  const actionErrorRef = useRef<HTMLParagraphElement>(null)
  const transitionTriggerRef = useRef<HTMLButtonElement | null>(null)
  const detailsTriggerRef = useRef<HTMLButtonElement | null>(null)
  const ordersTableRef = useRef<OrdersTableHandle>(null)
  const focusTableAfterReloadRef = useRef(false)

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

  useEffect(() => {
    if (actionError) {
      window.requestAnimationFrame(() => actionErrorRef.current?.focus())
    }
  }, [actionError])

  useEffect(() => {
    if (ordersState.status === 'ready' && focusTableAfterReloadRef.current) {
      focusTableAfterReloadRef.current = false
      ordersTableRef.current?.focusSummary()
    }
  }, [ordersState.status])

  const total = ordersState.total ?? 0
  const totalPages = Math.max(1, Math.ceil(total / rowsPerPage))

  const changeStatus = (status: OrdersTab) => {
    if (actionInFlightRef.current) {
      return
    }

    setActionError(null)
    setActionSuccess(null)
    setStatusFilter(status)
    setCurrentPage(1)
    window.requestAnimationFrame(() => {
      document.getElementById(`orders-${status.replace('_', '-')}-tab`)?.focus()
    })
  }

  const changeSort = () => {
    if (actionInFlightRef.current) {
      return
    }

    setSortDirection((currentDirection) => (
      currentDirection === 'ascending' ? 'descending' : 'ascending'
    ))
    setCurrentPage(1)
  }

  const changeRowsPerPage = (nextRowsPerPage: number) => {
    if (actionInFlightRef.current) {
      return
    }

    setRowsPerPage(nextRowsPerPage)
    setCurrentPage(1)
  }

  const resetFilters = () => {
    if (actionInFlightRef.current) {
      return
    }

    setActionError(null)
    setActionSuccess(null)
    setQuery('')
    setDebouncedQuery('')
    setStatusFilter('all')
    setSortDirection('descending')
    setCurrentPage(1)
  }

  const processOrderDecision = async (
    order: AdminOrderSummary,
    targetStatus: AdminOrderDecisionStatus,
  ): Promise<void> => {
    if (actionInFlightRef.current) {
      return
    }

    if (!accessToken) {
      setTransitionToConfirm(null)
      transitionTriggerRef.current = null
      setActionError('Votre session n’est plus disponible. Reconnectez-vous puis réessayez.')
      return
    }

    actionInFlightRef.current = true
    setActionError(null)
    setActionSuccess(null)
    setActionInProgress({ orderId: order.id, targetStatus })

    try {
      await updateAdminOrderStatus({
        accessToken,
        orderId: order.id,
        status: targetStatus,
      })

      const fullName = `${order.client.firstName} ${order.client.lastName}`
      const movesOutOfCurrentView = statusFilter !== 'all'
        && statusFilter === order.status
        && targetStatus !== order.status
      const nextTotal = movesOutOfCurrentView ? Math.max(0, total - 1) : total
      const nextLastPage = Math.max(1, Math.ceil(nextTotal / rowsPerPage))
      const nextPage = Math.min(currentPage, nextLastPage)

      transitionTriggerRef.current = null
      setTransitionToConfirm(null)
      setActionSuccess(
        targetStatus === 'in_progress'
          ? `La commande de ${fullName} a été validée.`
          : targetStatus === 'active'
            ? `La commande de ${fullName} a été terminée.`
            : `La commande de ${fullName} a été annulée.`,
      )
      setOrdersState((currentState) => ({
        status: 'loading',
        orders: [],
        total: nextTotal,
        statusCounts: updateStatusCounts(currentState.statusCounts, order.status, targetStatus),
      }))
      focusTableAfterReloadRef.current = true

      if (nextPage === currentPage) {
        setReloadVersion((currentVersion) => currentVersion + 1)
      } else {
        setCurrentPage(nextPage)
      }
    } catch (error: unknown) {
      transitionTriggerRef.current = null
      setTransitionToConfirm(null)
      setActionError(getOrderActionErrorMessage(error))

      if (error instanceof ApiError && (error.status === 404 || error.status === 409)) {
        setReloadVersion((currentVersion) => currentVersion + 1)
      }
    } finally {
      actionInFlightRef.current = false
      setActionInProgress(null)
    }
  }

  const requestOrderTransition = (
    order: AdminOrderSummary,
    targetStatus: AdminOrderDecisionStatus,
    trigger: HTMLButtonElement,
  ) => {
    if (actionInFlightRef.current) {
      return
    }

    transitionTriggerRef.current = trigger
    setActionError(null)
    setActionSuccess(null)
    setTransitionToConfirm({ order, targetStatus })
  }

  const closeOrderTransition = () => {
    if (actionInFlightRef.current) {
      return
    }

    const trigger = transitionTriggerRef.current
    transitionTriggerRef.current = null
    setTransitionToConfirm(null)
    window.requestAnimationFrame(() => {
      if (trigger?.isConnected) {
        trigger.focus()
      } else {
        ordersTableRef.current?.focusSummary()
      }
    })
  }

  const confirmOrderTransition = () => {
    if (transitionToConfirm) {
      void processOrderDecision(
        transitionToConfirm.order,
        transitionToConfirm.targetStatus,
      )
    }
  }

  const viewOrder = (order: AdminOrderSummary, trigger: HTMLButtonElement) => {
    if (actionInFlightRef.current) {
      return
    }

    detailsTriggerRef.current = trigger
    setOrderToView(order)
  }

  const closeOrderDetails = () => {
    const trigger = detailsTriggerRef.current
    detailsTriggerRef.current = null
    setOrderToView(null)
    window.requestAnimationFrame(() => {
      if (trigger?.isConnected) {
        trigger.focus()
      } else {
        ordersTableRef.current?.focusSummary()
      }
    })
  }

  const isPendingValidation = statusFilter === 'pending'
  const isInProgressManagement = statusFilter === 'in_progress'
  const isStatusFixed = statusFilter !== 'all'
  const tableMode = isPendingValidation
    ? 'pending-validation'
    : isInProgressManagement
      ? 'in-progress-management'
      : isStatusFixed
        ? 'terminal'
        : 'overview'

  const changeQuery = (nextQuery: string) => {
    if (!actionInFlightRef.current) {
      setQuery(nextQuery)
    }
  }

  const changePage = (nextPage: number) => {
    if (!actionInFlightRef.current) {
      setCurrentPage(nextPage)
    }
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
          isStatusFixed={isStatusFixed}
          onQueryChange={changeQuery}
          onStatusChange={changeStatus}
          onReset={resetFilters}
        />
        {isPendingValidation && (
          <PendingOrdersNotice
            pendingCount={ordersState.statusCounts?.pending ?? total}
          />
        )}
        {isInProgressManagement && (
          <InProgressOrdersNotice
            inProgressCount={ordersState.statusCounts?.in_progress ?? total}
          />
        )}
        {actionError && (
          <p
            ref={actionErrorRef}
            className="admin-decision-feedback admin-decision-feedback--error"
            role="alert"
            aria-live="assertive"
            tabIndex={-1}
          >
            {actionError}
          </p>
        )}
        {actionSuccess && (
          <p
            className="admin-decision-feedback admin-decision-feedback--success"
            role="status"
            aria-live="polite"
          >
            {actionSuccess}
          </p>
        )}
        <OrdersTable
          ref={ordersTableRef}
          orders={ordersState.orders}
          resultCount={total}
          currentPage={currentPage}
          totalPages={totalPages}
          rowsPerPage={rowsPerPage}
          sortDirection={sortDirection}
          mode={tableMode}
          processingOrder={actionInProgress}
          onSort={changeSort}
          onValidate={(order, trigger) => requestOrderTransition(order, 'in_progress', trigger)}
          onComplete={(order, trigger) => requestOrderTransition(order, 'active', trigger)}
          onCancel={(order, trigger) => requestOrderTransition(order, 'cancelled', trigger)}
          onViewOrder={viewOrder}
          onPageChange={changePage}
          onRowsPerPageChange={changeRowsPerPage}
          isLoading={ordersState.status === 'loading'}
          hasError={ordersState.status === 'error'}
          onRetry={() => setReloadVersion((currentVersion) => currentVersion + 1)}
        />
      </section>
      {transitionToConfirm && (
        <OrderTransitionDialog
          order={transitionToConfirm.order}
          targetStatus={transitionToConfirm.targetStatus}
          isProcessing={actionInProgress?.orderId === transitionToConfirm.order.id
            && actionInProgress.targetStatus === transitionToConfirm.targetStatus}
          onCancel={closeOrderTransition}
          onConfirm={confirmOrderTransition}
        />
      )}
      {orderToView && (
        <OrderDetailsDialog order={orderToView} onClose={closeOrderDetails} />
      )}
    </>
  )
}

export default AllOrdersPanel
