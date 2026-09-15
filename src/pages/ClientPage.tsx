import { useEffect, useRef, useState } from 'react'
import {
  getCollectionGroups,
  type CollectionSortOrder,
} from '../api/collection.api'
import { useAuth } from '../auth/AuthContext'
import CatalogueAction from '../components/client/CatalogueAction'
import ClientLayout from '../components/client/ClientLayout'
import CollectionResults from '../components/client/CollectionResults'
import CollectionToolbar from '../components/client/CollectionToolbar'
import type { CollectionProductGroup } from '../types/collection'

type CollectionLoadStatus = 'loading' | 'ready' | 'error'

interface CollectionState {
  status: CollectionLoadStatus
  groups: CollectionProductGroup[]
  totalGroups: number
  totalItems: number
}

const initialCollectionState: CollectionState = {
  status: 'loading',
  groups: [],
  totalGroups: 0,
  totalItems: 0,
}

function isAbortError(error: unknown): boolean {
  return error instanceof Error && error.name === 'AbortError'
}

function ClientPage() {
  const { accessToken } = useAuth()
  const [collectionState, setCollectionState] = useState(initialCollectionState)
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

    if (!accessToken) {
      setCollectionState(initialCollectionState)
      return
    }

    const controller = new AbortController()
    let active = true

    setCollectionState((currentState) => ({
      ...currentState,
      status: 'loading',
      groups: [],
    }))

    void getCollectionGroups({
      accessToken,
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

        const lastPage = Math.max(1, Math.ceil(response.totalGroups / pageSize))

        if (currentPage > lastPage) {
          setCollectionState({
            status: 'loading',
            groups: [],
            totalGroups: response.totalGroups,
            totalItems: response.totalItems,
          })
          setCurrentPage(lastPage)
          return
        }

        setCollectionState({
          status: 'ready',
          groups: response.groups,
          totalGroups: response.totalGroups,
          totalItems: response.totalItems,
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

        setCollectionState({
          status: 'error',
          groups: [],
          totalGroups: 0,
          totalItems: 0,
        })
      })

    return () => {
      active = false
      controller.abort()
    }
  }, [accessToken, currentPage, debouncedQuery, pageSize, reloadVersion, sortOrder])

  const totalPages = Math.max(1, Math.ceil(collectionState.totalGroups / pageSize))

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
      <div className="admin-page client-collection-page" aria-labelledby="client-collection-title">
        <header className="admin-page-header">
          <div className="admin-page-header__copy">
            <h1 id="client-collection-title" className="admin-page-title">Ma collection</h1>
            <p className="admin-page-subtitle">
              Retrouvez les produits qui composent votre collection Médusa.
            </p>
          </div>
          <CatalogueAction />
        </header>

        <CollectionToolbar
          query={query}
          sortOrder={sortOrder}
          onQueryChange={setQuery}
          onSortOrderChange={changeSortOrder}
        />

        <CollectionResults
          groups={collectionState.groups}
          totalGroups={collectionState.totalGroups}
          totalItems={collectionState.totalItems}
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

export default ClientPage
