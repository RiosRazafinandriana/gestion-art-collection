export type OrderStatus = 'pending' | 'in_progress' | 'active' | 'inactive'

export interface OrderClientSummary {
  id: string
  firstName: string
  lastName: string
  email: string
}

export interface AdminOrderSummary {
  id: string
  client: OrderClientSummary
  status: OrderStatus
  createdAt: string
}

export type OrderStatusCounts = Record<OrderStatus, number>
