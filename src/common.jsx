import React, { createContext, useContext, useState, useEffect, useMemo } from 'react'
import books from './library.json'
import { source, coverURL } from './storage'
import {
  Globe,
  Moon,
  Sun,
  Sparkles,
  BookOpen,
  ArrowRight,
  Bookmark,
  Download,
  ChevronRight,
} from 'lucide-react'

export const Ctx = createContext(null)
export const useApp = () => useContext(Ctx)
export const levelOf = (g) => (g == null ? -1 : g === 0 ? 0 : g <= 5 ? 1 : g <= 10 ? 2 : 3)
export const enDigits = (s) => String(s).replace(/[০-৯]/g, (c) => String(c.charCodeAt(0) - 2534))
export function usePref(key, defaultValue) {
  const [v, set] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('bb.' + key)) ?? defaultValue
    } catch {
      return defaultValue
    }
  })
  useEffect(() => {
    try {
      localStorage.setItem('bb.' + key, JSON.stringify(v))
    } catch {}
  }, [key, v])
  return [v, set]
}
export const levels = [
  ['প্রাক-প্রাথমিক', 'Pre-primary', '৪+ ও ৫+ বছর', 'Ages 4+ & 5+'],
  ['প্রাথমিক', 'Primary', '১ম – ৫ম শ্রেণি', 'Classes 1–5'],
  ['মাধ্যমিক', 'Secondary', '৬ষ্ঠ – ১০ম শ্রেণি', 'Classes 6–10'],
  ['উচ্চ মাধ্যমিক', 'Higher secondary', 'একাদশ – দ্বাদশ', 'Classes 11–12'],
]
export const variants = {
  any: ['পিডিএফ', 'PDF'],
  all: ['উভয় ভার্সন', 'Both versions'],
  bn: ['বাংলা ভার্সন', 'Bangla version'],
  en: ['ইংরেজি ভার্সন', 'English version'],
}
const gradeNames = [
  'প্রাক-প্রাথমিক',
  'প্রথম',
  'দ্বিতীয়',
  'তৃতীয়',
  'চতুর্থ',
  'পঞ্চম',
  'ষষ্ঠ',
  'সপ্তম',
  'অষ্টম',
  'নবম–দশম',
  '',
  'একাদশ–দ্বাদশ',
]
export function language(lang) {
  const t = (a, b) => (lang === 'bn' ? a : b)
  const num = (n) =>
    t(
      String(n).replace(/[0-9]/g, (x) => '০১২৩৪৫৬৭৮৯'[x]),
      String(n),
    )
  const grade = (g, age) =>
    g == null
      ? t('অন্যান্য বই', 'Other books')
      : g === 0
        ? age
          ? t(num(age) + '+ বছর', 'Ages ' + age + '+')
          : t('প্রাক-প্রাথমিক', 'Pre-primary')
        : t(gradeNames[g] + ' শ্রেণি', 'Class ' + (g === 9 ? '9–10' : g === 11 ? '11–12' : g))
  return { t, num, grade }
}
export function useLibrary() {
  const [catalog, setCatalog] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem('bb.catalog.v2'))
      if (Array.isArray(saved?.hidden) && Array.isArray(saved.items) && saved.aliases) return saved
    } catch {}
    return { items: [], hidden: [], aliases: {} }
  })
  const [checking, setChecking] = useState(true)
  useEffect(() => {
    const controller = new AbortController()
    let busy = false
    let checked = 0
    async function refresh() {
      if (busy || document.hidden || Date.now() - checked < 30000) return
      busy = true
      try {
        const res = await fetch('/api/catalog?view=library', {
          signal: AbortSignal.any([controller.signal, AbortSignal.timeout(9000)]),
        })
        if (!res.ok) throw new Error('Catalogue unavailable')
        const items = await res.json()
        if (!Array.isArray(items?.items) || !Array.isArray(items.hidden) || !items.aliases) return
        const json = JSON.stringify(items)
        setCatalog((old) => (JSON.stringify(old) === json ? old : items))
        try {
          localStorage.setItem('bb.catalog.v2', json)
        } catch {}
        checked = Date.now()
      } catch {
        // Retain the last known good list during temporary network interruptions.
      } finally {
        busy = false
        if (!controller.signal.aborted) setChecking(false)
      }
    }
    refresh()
    const timer = setInterval(refresh, 120000)
    document.addEventListener('visibilitychange', refresh)
    window.addEventListener('online', refresh)
    return () => {
      clearInterval(timer)
      document.removeEventListener('visibilitychange', refresh)
      window.removeEventListener('online', refresh)
      controller.abort()
    }
  }, [])
  const library = useMemo(() => {
    const hidden = new Set(catalog.hidden)
    return [...catalog.items, ...books].filter((b) => !hidden.has(b.id))
  }, [catalog])
  const index = useMemo(() => new Map(library.map((b) => [b.id, b])), [library])
  return {
    library,
    getBook: (id) => index.get(catalog.aliases[id] || id),
    checking,
    aliases: catalog.aliases,
  }
}
export const downloadURL = (b) =>
  b.asset || (__LOCAL_BOOKS__ ? '/books/' + b.id + '.pdf' : source(b.id))
export function IconButton({ label, children, className = '', ...props }) {
  return (
    <button type="button" className={'icon ' + className} title={label} aria-label={label} {...props}>
      {children}
    </button>
  )
}
export function Settings({ small = false }) {
  const { t, lang, setLang, dark, setDark, moving, setMoving } = useApp()
  return (
    <div className={'settings' + (small ? ' small' : '')}>
      <IconButton
        className="language"
        label={t('Switch to English', 'বাংলা ভাষা চালু করো')}
        onClick={() => setLang(lang === 'bn' ? 'en' : 'bn')}
      >
        <Globe size={18} />
        {t('EN', 'বাংলা')}
      </IconButton>
      <IconButton
        label={dark ? t('লাইট মোড', 'Light mode') : t('ডার্ক মোড', 'Dark mode')}
        onClick={() => setDark(!dark)}
      >
        {dark ? <Sun /> : <Moon />}
      </IconButton>
      <IconButton
        label={
          moving
            ? t('অ্যানিমেশন বন্ধ করো', 'Turn off animations')
            : t('অ্যানিমেশন চালু করো', 'Turn on animations')
        }
        className={'motion ' + (moving ? 'on' : '')}
        aria-pressed={moving}
        onClick={() => setMoving(!moving)}
      >
        <Sparkles />
      </IconButton>
    </div>
  )
}
export function Save({ book }) {
  const { t, saved, toggle } = useApp()
  const has = saved.includes(book.id)
  return (
    <IconButton
      className={'save ' + (has ? 'marked' : '')}
      aria-pressed={has}
      label={has ? t('বুকমার্ক সরাও', 'Remove bookmark') : t('বুকমার্ক করো', 'Bookmark')}
      onClick={() => toggle(book.id)}
    >
      <Bookmark fill={has ? 'currentColor' : 'none'} />
    </IconButton>
  )
}
export function Card({ book: b }) {
  const { t, num, grade, recent } = useApp()
  const pos = recent[b.id]?.page
  const url = '#read/' + b.id
  return (
    <article className="card glass">
      <div className={'bookpic tone' + Math.max(0, levelOf(b.grade))}>
        <a href={url} aria-label={b.title}>
          <img loading="lazy" decoding="async" src={coverURL(b)} alt={b.title} />
        </a>
        <Save book={b} />
        {pos > 1 && (
          <div className="progress">
            <i style={{ width: (100 * pos) / b.pages + '%' }} />
          </div>
        )}
      </div>
      <div className="details">
        <div className="meta">
          {grade(b.grade, b.age)}{' '}
          {b.year && (
            <>
              <span>·</span> {num(b.year)}
            </>
          )}
        </div>
        <a href={url} className="bookname">
          {b.title}
        </a>
        <div className="extra">
          {t(...variants[b.version])} · {num(b.pages)} {t('পৃষ্ঠা', 'pages')}
        </div>
        <div className="actions">
          <a className="readbtn" href={url}>
            <BookOpen size={17} />
            {pos > 1 ? t('পৃষ্ঠা ' + num(pos) + ' থেকে', 'Page ' + pos) : t('বই পড়ো', 'Read')}
          </a>
          <a
            className="icon"
            download={b.title + '.pdf'}
            href={downloadURL(b)}
            aria-label={t('ডাউনলোড', 'Download') + ' ' + b.title}
            title={t('ডাউনলোড', 'Download') + ' · ' + num((b.size / 1048576).toFixed(1)) + ' MB'}
          >
            <Download size={18} />
          </a>
        </div>
      </div>
    </article>
  )
}
export function SectionTitle({ icon: Icon, children, href, link }) {
  const { t } = useApp()
  return (
    <div className="section-title">
      <h2>
        <Icon />
        {children}
      </h2>
      {href && (
        <a className="seeall" href={href}>
          {link || t('সব বই দেখো', 'All books')}
          <ArrowRight size={18} />
        </a>
      )}
    </div>
  )
}
export function Grid({ books, limit = 20 }) {
  const [n, set] = useState(limit)
  const { t } = useApp()
  return (
    <>
      <div className="shelf">
        {books.slice(0, n).map((b) => (
          <Card key={b.id} book={b} />
        ))}
      </div>
      {books.length > n && (
        <button className="more solid" onClick={() => set(n + limit)}>
          {t('আরও বই দেখো', 'Load more')} <ChevronRight size={18} />
        </button>
      )}
    </>
  )
}
