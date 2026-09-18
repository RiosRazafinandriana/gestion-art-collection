export interface CollectionProductSummary {
  id: string
  name: string
  imageUrl: string | null
}

export interface CollectionProductGroup {
  product: CollectionProductSummary
  quantity: number
  latestAddedAt: string
}

export type CollectionInstanceStatus = 'pending' | 'in_progress' | 'active' | 'inactive'

export interface CollectionInstanceImage {
  id: string
  url: string
  createdAt: string
}

export interface CollectionInstanceProduct {
  id: string
  name: string
  price: number
  imageUrl: string | null
}

export interface CollectionInstance {
  id: string
  customName: string | null
  status: CollectionInstanceStatus
  createdAt: string
  product: CollectionInstanceProduct
  images: CollectionInstanceImage[]
}
