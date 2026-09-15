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
