import { useEffect, useRef, useState } from 'react'
import {
  cancelClientOrder,
  getClientOrder,
  getClientOrders,
  type OrdersSortOrder,
} from '../api/orders.api'
import { ApiError } from '../api/http'
import { useAuth } from '../auth/AuthContext'
import ClientConfirmationDialog from '../components/client/ClientConfirmationDialog'
import ClientLayout from '../components/client/ClientLayout'
import ClientOrderDetailsDialog from '../components/client/ClientOrderDetailsDialog'
import ClientOrdersResults from '../components/client/ClientOrdersResults'
import ClientOrdersToolbar from '../components/client/ClientOrdersToolbar'
import ClientOrderTabs, {
  type ClientOrdersTab,
} from '../components/client/ClientOrderTabs'
import type {
  ClientOrderSummary,
  ClientOrderDetail,
  OrderStatus,
  OrderStatusCounts,
} from '../types/order'

type OrdersLoadStatus = 'loading' | 'ready' | 'error'
type OrderDetailLoadStatus = 'idle' | 'loading' | 'ready' | 'error'

interface ClientOrdersState {
  status: OrdersLoadStatus
  orders: ClientOrderSummary[]
  total: number
  statusCounts?: OrderStatusCounts
}

interface ActionFeedback {
  kind: 'error' | 'success'
  message: string
}

const initialOrdersState: ClientOrdersState = {
  status: 'loading',
  orders: [],
  total: 0,
}

const statusesByTab: Record<ClientOrdersTab, readonly OrderStatus[]> = {
  current: ['pending', 'in_progress'],
  completed: ['active'],
  cancelled: ['cancelled'],
}

function isAbortError(error: unknown): boolean {
  return error instanceof Error && error.name === 'AbortError'
}

function cancellationErrorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    switch (error.status) {
      case 400:
        return 'La demande d’annulation est invalide.'
      case 401:
        return 'Votre session a expiré. Reconnectez-vous puis réessayez.'
      case 403:
        return 'Vous n’avez pas l’autorisation d’annuler cette commande.'
      case 404:
        return 'Cette commande n’est plus disponible. La liste a été actualisée.'
      case 409:
        return 'Le statut de cette commande a déjà changé. La liste a été actualisée.'
      default:
        return error.status >= 500
          ? 'Le serveur n’a pas pu annuler la commande. Veuillez réessayer.'
          : error.message
    }
  }

  return 'Impossible de contacter le serveur. Vérifiez votre connexion puis réessayez.'
}

function detailErrorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    switch (error.status) {
      case 401:
        return 'Votre session a expiré. Reconnectez-vous puis réessayez.'
      case 403:
        return 'Vous n’avez pas l’autorisation de consulter cette commande.'
      case 404:
        return 'Cette commande n’est plus disponible.'
      default:
        return error.status >= 500
          ? 'Le serveur n’a pas pu récupérer cette commande.'
          : error.message
    }
  }

  return 'Impossible de contacter le serveur. Vérifiez votre connexion puis réessayez.'
}

function updateCountsAfterCancellation(
  counts: OrderStatusCounts | undefined,
  sourceStatus: OrderStatus,
): OrderStatusCounts | undefined {
  if (!counts) {
    return undefined
  }

  return {
    ...counts,
    [sourceStatus]: Math.max(0, counts[sourceStatus] - 1),
    cancelled: counts.cancelled + 1,
  }
}

function ClientOrdersPage() {
  const { accessToken } = useAuth()
  const [ordersState, setOrdersState] = useState(initialOrdersState)
  const [activeTab, setActiveTab] = useState<ClientOrdersTab>('current')
  const [query, setQuery] = useState('')
  const [debouncedQuery, setDebouncedQuery] = useState('')
  const [sortOrder, setSortOrder] = useState<OrdersSortOrder>('desc')
  const [currentPage, setCurrentPage] = useState(1)
  const [pageSize, setPageSize] = useState(8)
  const [reloadVersion, setReloadVersion] = useState(0)
  const [orderToCancel, setOrderToCancel] = useState<ClientOrderSummary | null>(null)
  const [orderToView, setOrderToView] = useState<ClientOrderSummary | null>(null)
  const [orderDetail, setOrderDetail] = useState<ClientOrderDetail | null>(null)
  const [detailStatus, setDetailStatus] = useState<OrderDetailLoadStatus>('idle')
  const [detailError, setDetailError] = useState<string | null>(null)
  const [detailReloadVersion, setDetailReloadVersion] = useState(0)
  const [isCancelling, setIsCancelling] = useState(false)
  const [cancellationError, setCancellationError] = useState<string | null>(null)
  const [feedback, setFeedback] = useState<ActionFeedback | null>(null)
  const requestIdRef = useRef(0)
  const cancelTriggerRef = useRef<HTMLButtonElement | null>(null)
  const detailsTriggerRef = useRef<HTMLButtonElement | null>(null)
  const feedbackRef = useRef<HTMLParagraphElement>(null)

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
      ...currentState,
      status: 'loading',
      orders: [],
    }))

    void getClientOrders({
      accessToken,
      page: currentPage,
      pageSize,
      statuses: statusesByTab[activeTab],
      search: debouncedQuery || undefined,
      sortBy: 'created_at',
      sortOrder,
      signal: controller.signal,
    })
      .then((response) => {
        if (!active || controller.signal.aborted || requestId !== requestIdRef.current) {
          return
        }

        const lastPage = Math.max(1, Math.ceil(response.total / pageSize))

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
          total: 0,
          statusCounts: currentState.statusCounts,
        }))
      })

    return () => {
      active = false
      controller.abort()
    }
  }, [accessToken, activeTab, currentPage, debouncedQuery, pageSize, reloadVersion, sortOrder])

  useEffect(() => {
    if (!feedback) {
      return
    }

    const focusFrame = window.requestAnimationFrame(() => feedbackRef.current?.focus())
    return () => window.cancelAnimationFrame(focusFrame)
  }, [feedback])

  useEffect(() => {
    if (!accessToken || !orderToView) {
      return
    }

    const controller = new AbortController()
    let active = true

    setOrderDetail(null)
    setDetailError(null)
    setDetailStatus('loading')

    void getClientOrder({
      accessToken,
      orderId: orderToView.id,
      signal: controller.signal,
    })
      .then((detail) => {
        if (!active || controller.signal.aborted) {
          return
        }

        setOrderDetail(detail)
        setDetailStatus('ready')

        if (detail.status !== orderToView.status) {
          setReloadVersion((version) => version + 1)
        }
      })
      .catch((error: unknown) => {
        if (!active || controller.signal.aborted || isAbortError(error)) {
          return
        }

        setDetailError(detailErrorMessage(error))
        setDetailStatus('error')

        if (error instanceof ApiError && error.status === 404) {
          setReloadVersion((version) => version + 1)
        }
      })

    return () => {
      active = false
      controller.abort()
    }
  }, [accessToken, detailReloadVersion, orderToView])

  const totalPages = Math.max(1, Math.ceil(ordersState.total / pageSize))

  const changeTab = (nextTab: ClientOrdersTab) => {
    if (isCancelling) {
      return
    }

    setFeedback(null)
    setActiveTab(nextTab)
    setCurrentPage(1)
  }

  const changeSortOrder = (nextSortOrder: OrdersSortOrder) => {
    if (isCancelling) {
      return
    }

    setFeedback(null)
    setSortOrder(nextSortOrder)
    setCurrentPage(1)
  }

  const changeQuery = (nextQuery: string) => {
    if (isCancelling) {
      return
    }

    setFeedback(null)
    setQuery(nextQuery)
  }

  const changePageSize = (nextPageSize: number) => {
    if (isCancelling) {
      return
    }

    setPageSize(nextPageSize)
    setCurrentPage(1)
  }

  const resetFilters = () => {
    if (isCancelling) {
      return
    }

    setFeedback(null)
    setQuery('')
    setDebouncedQuery('')
    setSortOrder('desc')
    setCurrentPage(1)
  }

  const requestCancellation = (
    order: ClientOrderSummary,
    trigger: HTMLButtonElement,
  ) => {
    if (isCancelling) {
      return
    }

    cancelTriggerRef.current = trigger
    setFeedback(null)
    setCancellationError(null)
    setOrderToCancel(order)
  }

  const viewDetails = (
    order: ClientOrderSummary,
    trigger: HTMLButtonElement,
  ) => {
    if (isCancelling) {
      return
    }

    detailsTriggerRef.current = trigger
    setFeedback(null)
    setOrderDetail(null)
    setDetailError(null)
    setDetailStatus('loading')
    setOrderToView(order)
  }

  const closeDetails = () => {
    const trigger = detailsTriggerRef.current
    detailsTriggerRef.current = null
    setOrderToView(null)
    setOrderDetail(null)
    setDetailError(null)
    setDetailStatus('idle')
    window.requestAnimationFrame(() => trigger?.focus())
  }

  const requestCancellationFromDetails = (order: ClientOrderDetail) => {
    const returnTrigger = detailsTriggerRef.current

    detailsTriggerRef.current = null
    setOrderToView(null)
    setOrderDetail(null)
    setDetailError(null)
    setDetailStatus('idle')
    cancelTriggerRef.current = returnTrigger
    setFeedback(null)
    setCancellationError(null)
    setOrderToCancel(order)
  }

  const closeCancellation = () => {
    if (isCancelling) {
      return
    }

    const trigger = cancelTriggerRef.current
    cancelTriggerRef.current = null
    setCancellationError(null)
    setOrderToCancel(null)
    window.requestAnimationFrame(() => trigger?.focus())
  }

  const confirmCancellation = async () => {
    if (!accessToken || !orderToCancel || isCancelling) {
      return
    }

    const cancelledOrder = orderToCancel
    setIsCancelling(true)
    setCancellationError(null)

    try {
      await cancelClientOrder({
        accessToken,
        orderId: cancelledOrder.id,
      })

      const nextTotal = Math.max(0, ordersState.total - 1)
      const nextLastPage = Math.max(1, Math.ceil(nextTotal / pageSize))
      const nextPage = Math.min(currentPage, nextLastPage)

      cancelTriggerRef.current = null
      setOrderToCancel(null)
      setFeedback({
        kind: 'success',
        message: `La commande « ${cancelledOrder.product.name} » a été annulée.`,
      })
      setOrdersState((currentState) => ({
        status: 'loading',
        orders: [],
        total: nextTotal,
        statusCounts: updateCountsAfterCancellation(
          currentState.statusCounts,
          cancelledOrder.status,
        ),
      }))

      if (nextPage === currentPage) {
        setReloadVersion((version) => version + 1)
      } else {
        setCurrentPage(nextPage)
      }
    } catch (error) {
      const message = cancellationErrorMessage(error)

      if (error instanceof ApiError && (error.status === 404 || error.status === 409)) {
        cancelTriggerRef.current = null
        setOrderToCancel(null)
        setFeedback({ kind: 'error', message })
        setReloadVersion((version) => version + 1)
      } else {
        setCancellationError(message)
      }
    } finally {
      setIsCancelling(false)
    }
  }

  return (
    <ClientLayout>
      <div className="admin-page client-orders-page" aria-labelledby="client-orders-title">
        <header className="admin-page-header">
          <div className="admin-page-header__copy">
            <h1 id="client-orders-title" className="admin-page-title">Mes commandes</h1>
            <p className="admin-page-subtitle">
              Retrouvez le statut de vos commandes et suivez leur traitement.
            </p>
          </div>
        </header>

        <ClientOrderTabs
          activeTab={activeTab}
          counts={ordersState.statusCounts}
          disabled={isCancelling}
          onTabChange={changeTab}
        />

        <section
          id="client-orders-panel"
          role="tabpanel"
          aria-labelledby={`client-orders-${activeTab}-tab`}
        >
          <ClientOrdersToolbar
            query={query}
            sortOrder={sortOrder}
            disabled={isCancelling}
            onQueryChange={changeQuery}
            onSortOrderChange={changeSortOrder}
            onReset={resetFilters}
          />

          {feedback && (
            <p
              ref={feedbackRef}
              className={`admin-decision-feedback admin-decision-feedback--${feedback.kind} client-orders-feedback`}
              role={feedback.kind === 'error' ? 'alert' : 'status'}
              aria-live={feedback.kind === 'error' ? 'assertive' : 'polite'}
              tabIndex={-1}
            >
              {feedback.message}
            </p>
          )}

          <ClientOrdersResults
            orders={ordersState.orders}
            total={ordersState.total}
            currentPage={currentPage}
            totalPages={totalPages}
            pageSize={pageSize}
            isLoading={ordersState.status === 'loading'}
            hasError={ordersState.status === 'error'}
            hasSearch={debouncedQuery.length > 0}
            cancellingOrderId={isCancelling ? orderToCancel?.id : undefined}
            isCancellationPending={isCancelling}
            onCancel={requestCancellation}
            onViewDetails={viewDetails}
            onPageChange={(page) => {
              if (!isCancelling) {
                setCurrentPage(page)
              }
            }}
            onPageSizeChange={changePageSize}
            onRetry={() => setReloadVersion((version) => version + 1)}
          />
        </section>
      </div>

      {orderToView && (
        <ClientOrderDetailsDialog
          key={orderToView.id}
          order={orderToView}
          detail={orderDetail}
          isLoading={detailStatus === 'loading'}
          errorMessage={detailError}
          onRetry={() => setDetailReloadVersion((version) => version + 1)}
          onClose={closeDetails}
          onCancelOrder={requestCancellationFromDetails}
        />
      )}

      {orderToCancel && (
        <ClientConfirmationDialog
          title="Annuler cette commande ?"
          description={(
            <>
              La commande <strong>{orderToCancel.product.name}</strong> sera annulée.
              Cette action est irréversible.
            </>
          )}
          confirmLabel="Annuler la commande"
          progressLabel="Annulation"
          isProcessing={isCancelling}
          errorMessage={cancellationError}
          onCancel={closeCancellation}
          onConfirm={() => void confirmCancellation()}
        />
      )}
    </ClientLayout>
  )
}

export default ClientOrdersPage
