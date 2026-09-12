export type OrderStatus = 'pending' | 'in_progress' | 'active' | 'inactive'

export interface OrderClientSummary {
  id: string
  firstName: string
  lastName: string
  email: string
}

export interface OrderProductSummary {
  id: string
  name: string
  price: number
}

export interface AdminOrderSummary {
  id: string
  client: OrderClientSummary
  product: OrderProductSummary
  status: OrderStatus
  createdAt: string
}

export type OrderStatusCounts = Record<OrderStatus, number>
