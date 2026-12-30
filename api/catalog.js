import { getCatalog } from '../server/catalog.js'
export default async function handler(req, res) {
  if (req.method !== 'GET') return res.status(405).end()
  try {
    const catalog = await getCatalog()
    res.setHeader('Content-Type', 'application/json; charset=utf-8')
    res.setHeader('Cache-Control', 'public, max-age=30')
    res.setHeader('Vercel-CDN-Cache-Control', 'public, s-maxage=60, stale-if-error=86400')
    res.status(200).end(JSON.stringify(req.query?.view === 'library' ? catalog : catalog.items))
  } catch {
    res.status(503).end()
  }
}
