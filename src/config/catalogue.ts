function readCatalogueUrl(value: string | undefined): string | null {
  const candidate = value?.trim()

  if (!candidate) {
    return null
  }

  try {
    const url = new URL(candidate)

    if (url.protocol !== 'http:' && url.protocol !== 'https:') {
      return null
    }

    return url.toString()
  } catch {
    return null
  }
}

export const catalogueUrl = readCatalogueUrl(
  import.meta.env.VITE_FUNNEL_CATALOGUE_URL,
)
