const configuredApiBaseUrl = import.meta.env.VITE_API_BASE_URL?.trim() || '/api'
const apiBaseUrl = configuredApiBaseUrl.replace(/\/+$/, '')

type ApiRequestOptions = Omit<RequestInit, 'body'> & {
  body?: unknown
}

interface ApiErrorBody {
  message?: unknown
  error?: unknown
}

export class ApiError extends Error {
  readonly status: number
  readonly details: string[]
  readonly payload: unknown

  constructor(status: number, message: string, details: string[], payload: unknown) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.details = details
    this.payload = payload
  }
}

function getErrorDetails(payload: unknown): string[] {
  if (!payload || typeof payload !== 'object') {
    return []
  }

  const { message } = payload as ApiErrorBody

  if (Array.isArray(message)) {
    return message.filter((item): item is string => typeof item === 'string')
  }

  return typeof message === 'string' ? [message] : []
}

function getErrorMessage(payload: unknown, status: number): string {
  const details = getErrorDetails(payload)

  if (details.length > 0) {
    return details[0]
  }

  if (payload && typeof payload === 'object') {
    const { error } = payload as ApiErrorBody

    if (typeof error === 'string') {
      return error
    }
  }

  return `API request failed with status ${status}`
}

function buildUrl(path: string): string {
  return `${apiBaseUrl}${path.startsWith('/') ? path : `/${path}`}`
}

export async function apiRequest<T>(path: string, options: ApiRequestOptions = {}): Promise<T> {
  const headers = new Headers(options.headers)
  headers.set('Accept', 'application/json')

  let body: BodyInit | undefined

  if (options.body !== undefined) {
    if (options.body instanceof FormData) {
      body = options.body
    } else {
      headers.set('Content-Type', 'application/json')
      body = JSON.stringify(options.body)
    }
  }

  const response = await fetch(buildUrl(path), {
    ...options,
    headers,
    body,
  })

  if (response.status === 204) {
    if (!response.ok) {
      throw new ApiError(response.status, 'API request failed', [], null)
    }

    return undefined as T
  }

  const responseText = await response.text()
  let payload: unknown = null

  if (responseText) {
    try {
      payload = JSON.parse(responseText) as unknown
    } catch {
      payload = responseText
    }
  }

  if (!response.ok) {
    throw new ApiError(
      response.status,
      getErrorMessage(payload, response.status),
      getErrorDetails(payload),
      payload,
    )
  }

  return payload as T
}
