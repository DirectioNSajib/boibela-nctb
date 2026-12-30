import { defineConfig } from 'vite'
import fs from 'node:fs'
import { BLOCK } from './src/storage.js'
import api from './api/block.js'
import catalog from './api/catalog.js'

const local = !process.env.VERCEL && fs.existsSync('public/books/p4s-01-all.pdf')
function setup(server) {
  server.middlewares.use((req, res, next) => {
    const u = new URL(req.url, 'http://localhost')
    if (/^\/pdf\/(wasm|cmaps|iccs|standard_fonts)\/[a-zA-Z0-9_.-]+$/.test(u.pathname)) {
      const path = 'node_modules/pdfjs-dist/' + u.pathname.slice(5)
      if (!fs.existsSync(path) || !fs.statSync(path).isFile()) return next()
      res.setHeader(
        'Content-Type',
        path.endsWith('.wasm') ? 'application/wasm' : 'application/octet-stream',
      )
      return fs.createReadStream(path).pipe(res)
    }
    if (local && /^\/books\/[a-z0-9-]+\.pdf$/.test(u.pathname)) {
      const path = 'public' + u.pathname
      if (!fs.existsSync(path)) return next()
      res.setHeader('Content-Type', 'application/pdf')
      res.setHeader('Content-Length', fs.statSync(path).size)
      return fs.createReadStream(path).pipe(res)
    }
    if (!['/api/block', '/api/catalog'].includes(u.pathname)) return next()
    req.query = Object.fromEntries(u.searchParams)
    res.status = (code) => {
      res.statusCode = code
      return res
    }
    const { id, n } = req.query
    if (u.pathname === '/api/catalog') return catalog(req, res)
    if (local && /^[a-z0-9-]+$/.test(id) && /^\d+$/.test(n)) {
      const file = 'public/books/' + id + '.pdf'
      if (fs.existsSync(file))
        return fs.createReadStream(file, { start: n * BLOCK, end: (+n + 1) * BLOCK - 1 }).pipe(res)
    }
    return api(req, res)
  })
}
export default defineConfig({
  build: { copyPublicDir: false, target: 'es2022' },
  define: { __LOCAL_BOOKS__: JSON.stringify(local) },
  plugins: [
    {
      name: 'library',
      configureServer: setup,
      configurePreviewServer: setup,
      writeBundle() {
        for (const name of ['art', 'covers', 'logo.svg'])
          fs.cpSync('public/' + name, 'dist/' + name, { recursive: true })
        for (const name of ['wasm', 'cmaps', 'standard_fonts', 'iccs'])
          fs.cpSync('node_modules/pdfjs-dist/' + name, 'dist/pdf/' + name, { recursive: true })
      },
    },
  ],
})
