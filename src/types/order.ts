export type OrderStatus = 'pending' | 'in_progress' | 'active' | 'cancelled'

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

export interface ClientOrderProductSummary extends OrderProductSummary {
  imageUrl: string | null
}

export interface ClientOrderSummary {
  id: string
  product: ClientOrderProductSummary
  status: OrderStatus
  createdAt: string
}

export interface ClientOrderDetailProduct extends ClientOrderProductSummary {
  description: string | null
}

export interface ClientOrderDetail {
  id: string
  product: ClientOrderDetailProduct
  status: OrderStatus
  createdAt: string
  updatedAt: string | null
}

export type OrderStatusCounts = Record<OrderStatus, number>
