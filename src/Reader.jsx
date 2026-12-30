import React, { useState, useEffect, useRef } from 'react'
import {
  getDocument,
  GlobalWorkerOptions,
  PDFDataRangeTransport,
} from 'pdfjs-dist/legacy/build/pdf.mjs'
import worker from 'pdfjs-dist/legacy/build/pdf.worker.min.mjs?url'
import {
  ArrowLeft,
  Download,
  Maximize,
  Minimize,
  ChevronLeft,
  ChevronRight,
  Minus,
  Plus,
  MoveHorizontal,
  Scan,
  RotateCw,
  RefreshCcw,
} from 'lucide-react'
import { useApp, IconButton, Settings, Save, downloadURL, levelOf, enDigits } from './common'
import { BLOCK, coverURL } from './storage'
import { Decor } from './Decor'
import './reader.css'

GlobalWorkerOptions.workerSrc = worker

// Request only the blocks PDF.js asks for. The first and last blocks usually
// contain the header and cross-reference table, so start them together.
class BookTransport extends PDFDataRangeTransport {
  controller = new AbortController()
  pending = new Map()
  constructor(book, fail) {
    super(book.size, null, false)
    this.book = book
    this.fail = fail
  }
  async fetchBlock(n) {
    const signal = this.controller.signal
    for (let attempt = 0; attempt < 3; attempt++) {
      if (signal.aborted) throw new Error('Stopped')
      try {
        const res = await fetch('/api/block?id=' + this.book.id + '&n=' + n, { signal })
        if (!res.ok) throw new Error('Unavailable')
        const bytes = new Uint8Array(await res.arrayBuffer())
        if (bytes.length !== Math.min(BLOCK, this.length - n * BLOCK)) throw new Error('Incomplete')
        return bytes
      } catch (error) {
        if (signal.aborted || attempt === 2) throw error
        await new Promise((resolve) => setTimeout(resolve, 600 * (attempt + 1)))
      }
    }
  }
  block(n) {
    if (!this.pending.has(n)) this.pending.set(n, this.fetchBlock(n))
    return this.pending.get(n)
  }
  warm() {
    this.block(0).catch(() => {})
    this.block(Math.floor((this.length - 1) / BLOCK)).catch(() => {})
  }
  async requestDataRange(begin, end) {
    try {
      const first = Math.floor(begin / BLOCK)
      const bytes = new Uint8Array(end - begin)
      const count = Math.ceil(end / BLOCK) - first
      for (let i = 0; i < count; i += 4) {
        await Promise.all(
          Array.from({ length: Math.min(4, count - i) }, async (_, k) => {
            const n = first + i + k
            const data = await this.block(n)
            bytes.set(
              data.subarray(Math.max(0, begin - n * BLOCK), Math.min(BLOCK, end - n * BLOCK)),
              Math.max(0, n * BLOCK - begin),
            )
            this.pending.delete(n)
          }),
        )
      }
      if (!this.controller.signal.aborted) this.onDataRange(begin, bytes)
    } catch {
      if (!this.controller.signal.aborted) this.fail()
    }
  }
  abort() {
    this.controller.abort()
    this.pending.clear()
  }
}
export default function Reader({ book, back }) {
  const { t, num, grade, recent, setRecent, moving, lang } = useApp()
  const [page, setPage] = useState(recent[book.id]?.page || 1)
  const [scrub, setScrub] = useState(null)
  const [typed, setTyped] = useState(num(page))
  const [doc, setDoc] = useState(null)
  const [zoom, setZoom] = useState(1)
  const [fit, setFit] = useState('page')
  const [turn, setTurn] = useState(0)
  const [busy, setBusy] = useState(true)
  const [ready, setReady] = useState(false)
  const [failed, setFailed] = useState(false)
  const [attempt, setAttempt] = useState(0)
  const [full, setFull] = useState(false)
  const [box, setBox] = useState([0, 0])
  const root = useRef(),
    stage = useRef(),
    sheet = useRef(),
    start = useRef()
  const go = (n) => setPage(Math.max(1, Math.min(book.pages, n)))
  useEffect(() => {
    if (scrub == null) return
    const timeout = setTimeout(() => {
      go(scrub)
      setScrub(null)
    }, 250)
    return () => clearTimeout(timeout)
  }, [scrub])
  const close = () => {
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {})
    if (history.state?.boibelaRead) history.back()
    else location.replace('#' + back)
  }
  function fullscreen() {
    if (full) {
      if (document.fullscreenElement) document.exitFullscreen().catch(() => {})
      setFull(false)
    } else {
      setFull(true)
      root.current.requestFullscreen?.().catch(() => {})
    }
  }
  useEffect(() => {
    const sync = () => setFull(!!document.fullscreenElement)
    document.addEventListener('fullscreenchange', sync)
    const obs = new ResizeObserver(([r]) => setBox([r.contentRect.width, r.contentRect.height]))
    obs.observe(stage.current)
    root.current.focus({ preventScroll: true })
    return () => {
      obs.disconnect()
      document.removeEventListener('fullscreenchange', sync)
    }
  }, [])
  useEffect(() => {
    const key = (e) => {
      if (e.target.tagName === 'INPUT') return
      if (['ArrowLeft', 'PageUp', 'ArrowRight', 'PageDown', 'Home', 'End'].includes(e.key))
        e.preventDefault()
      if (e.key === 'ArrowLeft' || e.key === 'PageUp') go(page - 1)
      if (e.key === 'ArrowRight' || e.key === 'PageDown') go(page + 1)
      if (e.key === 'Home') go(1)
      if (e.key === 'End') go(book.pages)
      if (e.key === 'Escape') full ? fullscreen() : close()
      if (e.key === 'f') fullscreen()
    }
    addEventListener('keydown', key)
    return () => removeEventListener('keydown', key)
  })
  useEffect(() => setTyped(num(page)), [page, lang])
  useEffect(() => {
    let valid = true
    setFailed(false)
    setDoc(null)
    setBusy(true)
    const fail = () => {
      if (valid) setFailed(true)
    }
    const range = new BookTransport(book, fail)
    range.warm()
    const task = getDocument({
      range,
      length: book.size,
      rangeChunkSize: BLOCK,
      disableAutoFetch: true,
      disableStream: true,
      wasmUrl: '/pdf/wasm/',
      standardFontDataUrl: '/pdf/standard_fonts/',
      cMapUrl: '/pdf/cmaps/',
      cMapPacked: true,
      iccUrl: '/pdf/iccs/',
      isEvalSupported: false,
    })
    task.promise
      .then((d) => {
        if (valid) setDoc(d)
      })
      .catch(fail)
    return () => {
      valid = false
      range.abort()
      task.destroy().catch(() => {})
    }
  }, [book, attempt])
  useEffect(() => {
    if (!doc || !box[0] || !box[1] || failed) return
    let cancel = false,
      task,
      rendered
    setBusy(true)
    const draw = async () => {
      const p = await doc.getPage(page)
      if (cancel) return
      const rotation = (p.rotate + turn) % 360
      const vp = p.getViewport({ scale: 1, rotation })
      const width = box[0] - (box[0] < 700 ? 16 : 80)
      const height = box[1] - 24
      const base =
        fit === 'width'
          ? Math.min(width, 1250) / vp.width
          : Math.min(width / vp.width, height / vp.height)
      const scale = Math.max(0.1, base * zoom)
      const view = p.getViewport({ scale, rotation })
      const density = Math.min(
        Math.max(window.devicePixelRatio, 1.65),
        Math.sqrt(11000000 / (view.width * view.height)),
      )
      const canvas = document.createElement('canvas')
      canvas.width = Math.round(view.width * density)
      canvas.height = Math.round(view.height * density)
      canvas.style.width = view.width + 'px'
      canvas.style.height = view.height + 'px'
      rendered = p
      task = p.render({ canvas, viewport: view, transform: [density, 0, 0, density, 0, 0] })
      await task.promise
      if (cancel) return
      sheet.current.replaceChildren(canvas)
      stage.current.scrollTo({
        top: 0,
        left: Math.max(0, (stage.current.scrollWidth - stage.current.clientWidth) / 2),
      })
      setReady(true)
      setBusy(false)
      setRecent((prev) => ({ ...prev, [book.id]: { page, time: Date.now() } }))
    }
    draw().catch(() => {
      if (!cancel) setFailed(true)
    })
    return () => {
      cancel = true
      task?.cancel()
      rendered?.cleanup()
    }
  }, [page, fit, zoom, turn, doc, box, failed, book, setRecent])
  const zoomBy = (n) => setZoom((z) => Math.min(3, Math.max(0.5, Math.round((z + n) * 100) / 100)))
  function swipe(e) {
    if (!start.current || zoom > 1 || e.changedTouches.length !== 1) return
    const { clientX: x, clientY: y } = e.changedTouches[0]
    const [sx, sy] = start.current
    start.current = null
    if (Math.abs(x - sx) > 65 && Math.abs(y - sy) < 40) go(page + (x < sx ? 1 : -1))
  }
  const prev = t('আগের পৃষ্ঠা', 'Previous page'),
    next = t('পরের পৃষ্ঠা', 'Next page')
  const fitLabel = fit === 'width' ? t('পুরো পৃষ্ঠা', 'Fit page') : t('প্রস্থ অনুযায়ী', 'Fit width')
  return (
    <div
      className={'reader ' + (full ? 'full' : '')}
      ref={root}
      tabIndex={-1}
      role="dialog"
      aria-modal="true"
      aria-label={book.title}
    >
      <div className="r-top glass">
        <IconButton label={t('ফিরে যাও', 'Back')} onClick={close}>
          <ArrowLeft />
        </IconButton>
        <div className="booktitle">
          <strong>{book.title}</strong>
          <small>
            {grade(book.grade, book.age)} · {book.year && num(book.year) + ' · '}
            {num((book.size / 1048576).toFixed(1))} MB
          </small>
        </div>
        <Settings small />
        <Save book={book} />
        <a
          className="icon dload"
          href={downloadURL(book)}
          download={book.title + '.pdf'}
          title={t('ডাউনলোড', 'Download')}
          aria-label={t('ডাউনলোড', 'Download')}
        >
          <Download />
        </a>
        <IconButton
          label={full ? t('ফুলস্ক্রিন থেকে বের হও', 'Exit full screen') : t('ফুলস্ক্রিন', 'Full screen')}
          onClick={fullscreen}
        >
          {full ? <Minimize /> : <Maximize />}
        </IconButton>
      </div>
      <div className="readingarea">
        {moving && <Decor reader level={Math.max(0, levelOf(book.grade))} />}
        <div
          className="stage"
          ref={stage}
          onTouchStart={(e) => {
            start.current = e.touches.length === 1 ? [e.touches[0].clientX, e.touches[0].clientY] : null
          }}
          onTouchEnd={swipe}
        >
          {!ready && !failed && page === 1 && (
            <img className="previewcover" alt="" src={coverURL(book)} />
          )}
          <div ref={sheet} className="sheet" role="img" aria-label={book.title + ' · ' + num(page)} />
        </div>
        {busy && !failed && (
          <div role="status" className="progress-label glass">
            <RefreshCcw size={16} />
            {t('পৃষ্ঠা খুলছে…', 'Loading page…')}
          </div>
        )}
        {failed && (
          <div className="loaderror glass">
            <p>
              {t(
                'পৃষ্ঠা লোড করা যায়নি। আবার চেষ্টা করো অথবা PDF ডাউনলোড করো।',
                'This page could not load. Try again or download the PDF.',
              )}
            </p>
            <button className="solid" onClick={() => setAttempt((v) => v + 1)}>
              {t('আবার চেষ্টা করো', 'Try again')}
            </button>
            <a href={downloadURL(book)} download>
              {t('ডাউনলোড', 'Download')}
            </a>
          </div>
        )}
      </div>
      <div className="r-bottom glass">
        <div className="paging">
          <IconButton label={prev} disabled={page === 1} onClick={() => go(page - 1)}>
            <ChevronLeft />
          </IconButton>
          <form
            onSubmit={(e) => {
              e.preventDefault()
              const n = Number(enDigits(typed))
              if (Number.isInteger(n) && n > 0) {
                go(n)
                setTyped(num(Math.min(n, book.pages)))
              } else setTyped(num(page))
              e.currentTarget.querySelector('input').blur()
            }}
          >
            <input
              maxLength={4}
              inputMode="numeric"
              aria-label={t('পৃষ্ঠা নম্বর', 'Page number')}
              value={scrub == null ? typed : num(scrub)}
              onFocus={(e) => e.target.select()}
              onChange={(e) => setTyped(e.target.value)}
            />{' '}
            / {num(book.pages)}
          </form>
          <IconButton label={next} disabled={page === book.pages} onClick={() => go(page + 1)}>
            <ChevronRight />
          </IconButton>
        </div>
        <input
          className="slider"
          type="range"
          aria-label={t('পৃষ্ঠা নির্বাচন', 'Select page')}
          value={scrub ?? page}
          min={1}
          max={book.pages}
          onChange={(e) => setScrub(+e.target.value)}
          onPointerUp={(e) => {
            go(+e.currentTarget.value)
            setScrub(null)
          }}
        />
        <div className="zoom">
          <IconButton
            label={t('ছোট করো', 'Zoom out')}
            disabled={zoom <= 0.5}
            onClick={() => zoomBy(-0.25)}
          >
            <Minus />
          </IconButton>
          <button className="percent" onClick={() => setZoom(1)}>
            {num(Math.round(zoom * 100))}%
          </button>
          <IconButton label={t('বড় করো', 'Zoom in')} disabled={zoom >= 3} onClick={() => zoomBy(0.25)}>
            <Plus />
          </IconButton>
          <IconButton
            label={fitLabel}
            onClick={() => {
              setZoom(1)
              setFit(fit === 'page' ? 'width' : 'page')
            }}
          >
            {fit === 'page' ? <MoveHorizontal /> : <Scan />}
          </IconButton>
          <IconButton
            label={t('পৃষ্ঠা ঘোরাও', 'Rotate page')}
            onClick={() => setTurn((v) => (v + 90) % 360)}
          >
            <RotateCw />
          </IconButton>
        </div>
      </div>
    </div>
  )
}
