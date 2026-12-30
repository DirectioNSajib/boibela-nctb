import { rawCatalog, releaseBase } from '../src/storage.js'

const knownGrades = new Set([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 11, null])
export function validBook(b) {
  if (
    !b ||
    !/^added-[a-f0-9]{24}$/.test(b.id) ||
    typeof b.asset !== 'string' ||
    !b.asset.startsWith(releaseBase) ||
    !/\.pdf$/i.test(b.asset) ||
    typeof b.title !== 'string' ||
    !b.title.trim() ||
    b.title.length > 500 ||
    !Number.isSafeInteger(b.pages) ||
    b.pages <= 0 ||
    !Number.isSafeInteger(b.size) ||
    b.size <= 0 ||
    b.size > 2147483648 ||
    !knownGrades.has(b.grade) ||
    !['bn', 'en', 'all', 'any'].includes(b.version) ||
    (b.year !== null && !/^20\d\d(?:–\d{2})?$/.test(b.year)) ||
    (b.grade === 0 ? ![4, 5].includes(b.age) : b.age !== null)
  )
    return false
  try {
    const url = new URL(b.asset)
    return (
      url.href.startsWith(releaseBase) &&
      !url.search &&
      !url.hash &&
      !url.username &&
      !url.password &&
      !url.pathname.includes('\\')
    )
  } catch {
    return false
  }
}

// The browser can only name an indexed book. Destinations come from the repository.
let cache = null
let last = 0
let inflight
export async function getAdditions() {
  if (cache && Date.now() - last < 45000) return cache
  if (inflight) return inflight
  inflight = (async () => {
    try {
      const res = await fetch(rawCatalog + 'books.json?rev=' + Math.floor(Date.now() / 60000), {
        signal: AbortSignal.timeout(8500),
      })
      if (!res.ok) throw new Error('Catalogue unavailable')
      const items = await res.json()
      if (!Array.isArray(items) || !items.every(validBook)) throw new Error('Invalid catalogue')
      cache = items
      last = Date.now()
      return cache
    } catch (e) {
      if (cache) return cache
      throw e
    } finally {
      inflight = null
    }
  })()
  return inflight
}
