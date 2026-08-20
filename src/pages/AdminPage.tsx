import { useMemo, useState } from 'react'
import AdminLayout from '../components/admin/AdminLayout'
import AdminPageHeader, { type RequestPeriod } from '../components/admin/AdminPageHeader'
import ClientTabs from '../components/admin/ClientTabs'
import PendingRequestsNotice from '../components/admin/PendingRequestsNotice'
import RegistrationRequestsTable, {
  type RegistrationRequestSort,
  type RegistrationRequestSortKey,
} from '../components/admin/RegistrationRequestsTable'
import RequestFilters, { type RequestDateOption } from '../components/admin/RequestFilters'
import { mockRegistrationRequests } from '../mocks/admin-client-requests'

const dateOptionFormatter = new Intl.DateTimeFormat('fr-FR', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
})

const requestDateOptions: RequestDateOption[] = Array.from(
  new Set(mockRegistrationRequests.map((request) => request.requestedAt.slice(0, 10))),
)
  .sort((firstDate, secondDate) => secondDate.localeCompare(firstDate))
  .map((date) => ({
    value: date,
    label: dateOptionFormatter.format(new Date(`${date}T12:00:00`)),
  }))

const latestMockRequestTime = Math.max(
  ...mockRegistrationRequests.map((request) => new Date(request.requestedAt).getTime()),
)

function normalizeSearchValue(value: string) {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLocaleLowerCase('fr-FR')
}

function AdminPage() {
  const [query, setQuery] = useState('')
  const [dateFilter, setDateFilter] = useState('all')
  const [period, setPeriod] = useState<RequestPeriod>('7')
  const [sort, setSort] = useState<RegistrationRequestSort>({
    key: 'requestedAt',
    direction: 'descending',
  })
  const [currentPage, setCurrentPage] = useState(1)
  const [rowsPerPage, setRowsPerPage] = useState(10)

  const filteredRequests = useMemo(() => {
    const normalizedQuery = normalizeSearchValue(query.trim())
    const direction = sort.direction === 'ascending' ? 1 : -1

    return mockRegistrationRequests
      .filter((request) => {
        if (period !== 'all') {
          const periodStart = new Date(latestMockRequestTime)
          periodStart.setDate(periodStart.getDate() - (Number(period) - 1))
          periodStart.setHours(0, 0, 0, 0)

          if (new Date(request.requestedAt).getTime() < periodStart.getTime()) {
            return false
          }
        }

        const matchesDate = dateFilter === 'all' || request.requestedAt.startsWith(dateFilter)

        if (!matchesDate) {
          return false
        }

        if (!normalizedQuery) {
          return true
        }

        return normalizeSearchValue(
          `${request.firstName} ${request.lastName} ${request.email}`,
        ).includes(normalizedQuery)
      })
      .sort((firstRequest, secondRequest) => {
        if (sort.key === 'name') {
          const firstName = `${firstRequest.firstName} ${firstRequest.lastName}`
          const secondName = `${secondRequest.firstName} ${secondRequest.lastName}`

          return firstName.localeCompare(secondName, 'fr-FR', { sensitivity: 'base' }) * direction
        }

        return firstRequest.requestedAt.localeCompare(secondRequest.requestedAt) * direction
      })
  }, [dateFilter, period, query, sort])

  const totalPages = Math.max(1, Math.ceil(filteredRequests.length / rowsPerPage))
  const visiblePage = Math.min(currentPage, totalPages)
  const firstRequestIndex = (visiblePage - 1) * rowsPerPage
  const visibleRequests = filteredRequests.slice(firstRequestIndex, firstRequestIndex + rowsPerPage)

  const changeQuery = (nextQuery: string) => {
    setQuery(nextQuery)
    setCurrentPage(1)
  }

  const changeDateFilter = (nextDate: string) => {
    setDateFilter(nextDate)
    setCurrentPage(1)
  }

  const changePeriod = (nextPeriod: RequestPeriod) => {
    setPeriod(nextPeriod)
    setCurrentPage(1)
  }

  const resetFilters = () => {
    setQuery('')
    setDateFilter('all')
    setPeriod('7')
    setCurrentPage(1)
  }

  const changeSort = (key: RegistrationRequestSortKey) => {
    setSort((currentSort) => ({
      key,
      direction:
        currentSort.key === key && currentSort.direction === 'ascending'
          ? 'descending'
          : 'ascending',
    }))
    setCurrentPage(1)
  }

  const changeRowsPerPage = (nextRowsPerPage: number) => {
    setRowsPerPage(nextRowsPerPage)
    setCurrentPage(1)
  }

  return (
    <AdminLayout>
      <div className="admin-page" aria-labelledby="admin-clients-title">
        <AdminPageHeader period={period} onPeriodChange={changePeriod} />
        <ClientTabs pendingCount={mockRegistrationRequests.length} />

        <section
          id="registration-requests-panel"
          role="tabpanel"
          aria-labelledby="registration-requests-tab"
        >
          <PendingRequestsNotice pendingCount={mockRegistrationRequests.length} />
          <RequestFilters
            query={query}
            dateFilter={dateFilter}
            dateOptions={requestDateOptions}
            onQueryChange={changeQuery}
            onDateFilterChange={changeDateFilter}
            onReset={resetFilters}
          />
          <RegistrationRequestsTable
            requests={visibleRequests}
            resultCount={filteredRequests.length}
            currentPage={visiblePage}
            totalPages={totalPages}
            rowsPerPage={rowsPerPage}
            sort={sort}
            onSort={changeSort}
            onPageChange={setCurrentPage}
            onRowsPerPageChange={changeRowsPerPage}
          />
        </section>
      </div>
    </AdminLayout>
  )
}

export default AdminPage
