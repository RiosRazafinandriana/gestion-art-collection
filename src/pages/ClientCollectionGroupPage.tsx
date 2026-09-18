import { ArrowLeft } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import {
  getCollectionInstances,
  type CollectionSortOrder,
} from '../api/collection.api'
import { useAuth } from '../auth/AuthContext'
import ClientLayout from '../components/client/ClientLayout'
import CollectionInstancesResults from '../components/client/CollectionInstancesResults'
import CollectionToolbar from '../components/client/CollectionToolbar'
import type { CollectionInstance } from '../types/collection'

type CollectionLoadStatus = 'loading' | 'ready' | 'error'

interface CollectionGroupState {
  status: CollectionLoadStatus
  instances: CollectionInstance[]
  total: number
  productName: string | null
}

const initialCollectionGroupState: CollectionGroupState = {
  status: 'loading',
  instances: [],
  total: 0,
  productName: null,
}

function isAbortError(error: unknown): boolean {
  return error instanceof Error && error.name === 'AbortError'
}

function ClientCollectionGroupPage() {
  const { productId } = useParams<{ productId: string }>()
  const { accessToken } = useAuth()
  const [collectionState, setCollectionState] = useState(initialCollectionGroupState)
  const [query, setQuery] = useState('')
  const [debouncedQuery, setDebouncedQuery] = useState('')
  const [sortOrder, setSortOrder] = useState<CollectionSortOrder>('desc')
  const [currentPage, setCurrentPage] = useState(1)
  const [pageSize, setPageSize] = useState(8)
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

    if (!accessToken || !productId) {
      setCollectionState((currentState) => ({
        ...currentState,
        status: productId ? 'loading' : 'error',
        instances: [],
      }))
      return
    }

    const controller = new AbortController()
    let active = true

    setCollectionState((currentState) => ({
      ...currentState,
      status: 'loading',
      instances: [],
    }))

    void getCollectionInstances({
      accessToken,
      productId,
      page: currentPage,
      pageSize,
      search: debouncedQuery || undefined,
      sortOrder,
      signal: controller.signal,
    })
      .then((response) => {
        if (!active || controller.signal.aborted || requestId !== requestIdRef.current) {
          return
        }

        const lastPage = Math.max(1, Math.ceil(response.total / pageSize))

        if (currentPage > lastPage) {
          setCollectionState((currentState) => ({
            ...currentState,
            status: 'loading',
            instances: [],
            total: response.total,
          }))
          setCurrentPage(lastPage)
          return
        }

        setCollectionState((currentState) => ({
          status: 'ready',
          instances: response.instances,
          total: response.total,
          productName: response.instances[0]?.product.name ?? currentState.productName,
        }))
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

        setCollectionState((currentState) => ({
          ...currentState,
          status: 'error',
          instances: [],
          total: 0,
        }))
      })

    return () => {
      active = false
      controller.abort()
    }
  }, [accessToken, currentPage, debouncedQuery, pageSize, productId, reloadVersion, sortOrder])

  const totalPages = Math.max(1, Math.ceil(collectionState.total / pageSize))

  const changeSortOrder = (nextSortOrder: CollectionSortOrder) => {
    setSortOrder(nextSortOrder)
    setCurrentPage(1)
  }

  const changePageSize = (nextPageSize: number) => {
    setPageSize(nextPageSize)
    setCurrentPage(1)
  }

  return (
    <ClientLayout>
      <div className="admin-page client-collection-page" aria-labelledby="client-collection-group-title">
        <header className="admin-page-header client-collection-group-header">
          <div className="admin-page-header__copy">
            <Link className="client-collection-back" to="/client/collection">
              <ArrowLeft aria-hidden="true" />
              <span>Retour à ma collection</span>
            </Link>
            <h1 id="client-collection-group-title" className="admin-page-title">
              {collectionState.productName ?? 'Exemplaires du produit'}
            </h1>
            <p className="admin-page-subtitle">
              Retrouvez et recherchez les exemplaires de ce produit.
            </p>
          </div>
        </header>

        <CollectionToolbar
          query={query}
          sortOrder={sortOrder}
          formLabel="Filtrer les exemplaires"
          searchLabel="Rechercher parmi les noms personnalisés"
          searchPlaceholder="Rechercher un nom personnalisé…"
          sortLabel="Trier les exemplaires"
          onQueryChange={setQuery}
          onSortOrderChange={changeSortOrder}
        />

        <CollectionInstancesResults
          instances={collectionState.instances}
          total={collectionState.total}
          currentPage={currentPage}
          totalPages={totalPages}
          pageSize={pageSize}
          isLoading={collectionState.status === 'loading'}
          hasError={collectionState.status === 'error'}
          hasSearch={debouncedQuery.length > 0}
          onPageChange={setCurrentPage}
          onPageSizeChange={changePageSize}
          onRetry={() => setReloadVersion((version) => version + 1)}
        />
      </div>
    </ClientLayout>
  )
}

export default ClientCollectionGroupPage
