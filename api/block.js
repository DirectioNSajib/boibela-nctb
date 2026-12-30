import { BLOCK, source } from '../src/storage.js'
import library from '../src/library.json' with { type: 'json' }
import { getAdditions } from '../server/catalog.js'

// The reader requests fixed blocks by number. Never accept a caller-supplied URL.
const sizes = new Map(library.map((b) => [b.id, b.size]))
export default async function handler(req, res) {
  const { id, n } = req.query
  let length = sizes.get(id)
  let url = length ? source(id) : null
  if (!length && req.method === 'GET' && typeof id === 'string' && /^added-[a-f0-9]{24}$/.test(id)) {
    try {
      const book = (await getAdditions()).find((b) => b.id === id)
      if (!book) return res.status(404).end()
      length = book.size
      url = book.asset
    } catch {
      return res.status(503).end()
    }
  }
  const start = Number(n) * BLOCK
  if (
    req.method !== 'GET' ||
    !length ||
    typeof n !== 'string' ||
    !/^(0|[1-9][0-9]{0,4})$/.test(n) ||
    start >= length
  )
    return res.status(400).end()
  const end = Math.min(length, start + BLOCK) - 1
  try {
    const r = await fetch(url, {
      headers: { Range: 'bytes=' + start + '-' + end },
      signal: AbortSignal.timeout(18000),
    })
    if (
      r.status !== 206 ||
      r.headers.get('content-range') !== 'bytes ' + start + '-' + end + '/' + length
    ) {
      await r.body?.cancel()
      return res.status(502).end()
    }
    const bytes = Buffer.from(await r.arrayBuffer())
    if (bytes.length !== end - start + 1) return res.status(502).end()
    res.setHeader('Content-Type', 'application/octet-stream')
    res.setHeader('X-Content-Type-Options', 'nosniff')
    res.setHeader('Cache-Control', 'public, max-age=604800, immutable')
    res.setHeader('Vercel-CDN-Cache-Control', 'public, s-maxage=2592000, stale-while-revalidate=86400')
    res.status(200).end(bytes)
  } catch {
    res.status(502).end()
  }
}
