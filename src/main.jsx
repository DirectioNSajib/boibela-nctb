import React, { useEffect, useState, useMemo, useRef, lazy, Suspense } from 'react'
import { createRoot } from 'react-dom/client'
import {
  House,
  LibraryBig,
  Bookmark,
  Heart,
  Search,
  ArrowRight,
  Layers,
  GraduationCap,
  BookOpen,
  BookMarked,
  History,
  ArrowUpRight,
  X,
  BookHeart,
  SearchX,
  ChevronDown,
  SlidersHorizontal,
  Mail,
  Phone,
} from 'lucide-react'
import '@fontsource-variable/noto-sans-bengali'
import '@fontsource-variable/nunito-sans'
import './style.css'
import {
  usePref,
  language,
  Ctx,
  useApp,
  useLibrary,
  levels,
  variants,
  levelOf,
  enDigits,
  Settings,
  Grid,
  SectionTitle,
  IconButton,
} from './common'
import { Sky, Decor } from './Decor'
import { academicYears } from './editions.js'
import { rawCatalog } from './storage.js'
const Reader = lazy(() => import('./Reader'))
const year = 'https://nctb.gov.bd/pages/static-pages/'
const links = [
  ['home', House, 'হোম', 'Home'],
  ['books', LibraryBig, 'বইঘর', 'Library'],
  ['saved', Bookmark, 'বুকমার্ক', 'Bookmarks'],
  ['about', Heart, 'আমাদের কথা', 'About us'],
]
const filters = [0, 1, 2, 3]
function Brand() {
  const { t } = useApp()
  return (
    <a className="brand" href="#home">
      <img alt="" width="47" height="44" src="/logo.svg" />
      {t('বইবেলা', 'BoiBela')}
    </a>
  )
}
function Header({ page }) {
  const { t } = useApp()
  return (
    <header className="glass">
      <Brand />
      <nav>
        {links.map(([url, I, b, e]) => (
          <a
            key={url}
            className={page === url ? 'active' : ''}
            href={'#' + url}
            aria-current={page === url ? 'page' : undefined}
          >
            <I />
            {t(b, e)}
          </a>
        ))}
      </nav>
      <Settings />
    </header>
  )
}
function SearchBar({ text = '', onChange }) {
  const { t } = useApp()
  const [q, set] = useState(text)
  const input = useRef(null)
  useEffect(() => {
    set(text)
  }, [text])
  function update(s) {
    set(s)
    onChange?.(s)
  }
  return (
    <form
      role="search"
      className="search glass"
      onSubmit={(e) => {
        e.preventDefault()
        if (!onChange)
          location.hash = 'books' + (q.trim() ? '?q=' + encodeURIComponent(q.trim()) : '')
        else input.current?.blur()
      }}
    >
      <Search className="magnify" />
      <input
        ref={input}
        value={q}
        onChange={(e) => update(e.target.value)}
        aria-label={t('বই খুঁজো', 'Search books')}
        placeholder={t('বই, বিষয় বা শ্রেণি খুঁজো…', 'Find a book, subject or class…')}
      />
      {q && (
        <IconButton
          label={t('মুছে ফেলো', 'Clear search')}
          onClick={() => {
            update('')
            input.current.focus()
          }}
        >
          <X />
        </IconButton>
      )}
      <button className="go" type="submit" aria-label={t('খুঁজো', 'Search')}>
        <ArrowRight />
      </button>
    </form>
  )
}
function Hero() {
  const { t, num, library } = useApp()
  return (
    <section className="hero">
      <Decor />
      <div className="intro">
        <div className="badge glass">
          <GraduationCap size={20} />
          {t('এনসিটিবি ডিজিটাল লাইব্রেরি', 'NCTB Digital Library')}
        </div>
        <h1>
          {t('তোমার সব বই,', 'Your textbooks,')}
          <br />
          <span>
            {t('এক ঠিকানায়', 'all in one place')}
            <svg
              className="stroke"
              viewBox="0 0 250 22"
              preserveAspectRatio="none"
              aria-hidden="true"
            >
              <path
                d="M4 17Q96 -3 245 14Q142 4 15 20"
                fill="#ffbb31"
                stroke="#ffbb31"
                strokeWidth="4"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            <svg
              className="rays"
              viewBox="0 0 33 39"
              fill="none"
              stroke="#ffac23"
              strokeWidth="5"
              strokeLinecap="round"
              aria-hidden="true"
            >
              <path d="M4 13L10 3M14 21L28 12M18 31L30 31" />
            </svg>
          </span>
        </h1>
        <p>
          {t(
            'প্রাক-প্রাথমিক থেকে উচ্চ মাধ্যমিক পর্যন্ত এনসিটিবির ' + num(library.length) + 'টি বই।',
            'Explore all ' + library.length + ' NCTB books from pre-primary to higher secondary.',
          )}
          <br className="wide" />
          {t(' অনলাইনে পড়ো অথবা ডাউনলোড করো বিনামূল্যে।', ' Read online or download for free.')}
        </p>
        <SearchBar />
      </div>
      <div className="art">
        <img
          draggable="false"
          fetchPriority="high"
          src="/art/hero.webp"
          alt={t(
            'ফুলে ঘেরা খোলা বইয়ের ওপর বসে দুই বন্ধু পড়ছে',
            'Two friends reading together in a storybook garden',
          )}
        />
      </div>
    </section>
  )
}
function Levels() {
  const { t } = useApp()
  return (
    <section className="levels">
      <SectionTitle icon={Layers} href="#books">
        {t('শিক্ষাস্তর বেছে নাও', 'Choose your level')}
      </SectionTitle>
      <div className="levelgrid">
        {levels.map(([bn, en, sub, suben], i) => (
          <a href={'#books?level=' + i} key={i} className={'level glass tone' + i}>
            <div>
              <h3>{t(bn, en)}</h3>
              <p>{t(sub, suben)}</p>
            </div>
            <span className="circle">
              <ArrowRight />
            </span>
            <img src={'/art/level-' + i + '.webp'} alt="" />
          </a>
        ))}
      </div>
    </section>
  )
}
function Mission({ full = false }) {
  const { t } = useApp()
  return (
    <section className={'mission glass ' + (full ? 'full' : '')}>
      <div className="motif">
        <BookHeart />
      </div>
      <h2>{t('শিক্ষা হোক সবার জন্য উন্মুক্ত', 'Learning belongs to everyone')}</h2>
      <p>
        {t(
          'বইবেলা একটি স্বাধীন ডিজিটাল পাঠাগার। আমাদের লক্ষ্য, ইন্টারনেটের মাধ্যমে বাংলাদেশের প্রতিটি শিক্ষার্থীর কাছে পাঠ্যবই পৌঁছে দেওয়া। ফোন বা কম্পিউটারে সহজেই পড়ো, আর পরে অফলাইনে পড়তে বই ডাউনলোড করে রাখো।',
          'BoiBela is an independent digital library. Our goal is to make textbooks accessible to every student in Bangladesh. Read online on your phone or computer and download books to study offline.',
        )}
      </p>
      {full && (
        <p>
          {t(
            'কোনো অ্যাকাউন্ট খুলতে হয় না। তোমার বুকমার্ক, পড়ার অগ্রগতি ও পছন্দগুলো এই ব্রাউজারেই সংরক্ষিত থাকে।',
            'There is no need to create an account. Bookmarks, reading history and preferences stay in this browser.',
          )}
        </p>
      )}
      <hr />
      <h3>{t('বইয়ের উৎস', 'Book sources')}</h3>
      <p>
        {t(
          'জাতীয় শিক্ষাক্রম ও পাঠ্যপুস্তক বোর্ডের (এনসিটিবি) প্রকাশ্যে পাওয়া পাঠ্যবই এখানে বিনামূল্যে পড়া যায়। বই ও প্রচ্ছদের স্বত্ব এনসিটিবি এবং সংশ্লিষ্ট স্বত্বাধিকারীদের।',
          'These publicly available textbooks from the National Curriculum and Textbook Board (NCTB) are free to read here. The books and cover art belong to NCTB and the respective rights holders.',
        )}
      </p>
      <div className="sources">
        {[
          ['695b97ffc4774958d7b70329', 'পাঠ্যবই ২০২৬', '2026 textbooks'],
          ['6ae03d7be0cf994829342115', 'উচ্চ মাধ্যমিক ২০২৬–২৭', 'Higher secondary 2026–27'],
          ['6922df2c933eb65569e20586', 'অতিরিক্ত বই ২০২৫', '2025 supplements'],
        ].map(([url, b, e]) => (
          <a key={url} href={year + url} target="_blank" rel="noreferrer">
            {t(b, e)} <ArrowUpRight size={15} />
          </a>
        ))}
      </div>
    </section>
  )
}
const recentList = (recent, getBook) => [
  ...new Set(
    Object.keys(recent)
      .sort((a, b) => recent[b].time - recent[a].time)
      .map(getBook)
      .filter(Boolean),
  ),
]
function Home() {
  const { t, recent, getBook, library } = useApp()
  const last = recentList(recent, getBook)
  const additions = library.filter((b) => b.asset)
  const picks = [
    ...new Set([
      ...['c01-01-all', 'c05-04-bn', 'c06-04-all', 'c09-09-bn', 'c11-01-all']
        .map(getBook)
        .filter(Boolean),
      ...library,
    ]),
  ].slice(0, 5)
  return (
    <>
      <Hero />
      <Levels />
      {additions.length > 0 && (
        <section className="featured">
          <SectionTitle icon={LibraryBig} href="#books">
            {t('নতুন বই', 'New arrivals')}
          </SectionTitle>
          <Grid books={additions.slice(0, 5)} />
        </section>
      )}
      <section className="featured">
        {last.length > 0 ? (
          <>
            <SectionTitle icon={History} href="#saved?recent=1" link={t('পড়ার ইতিহাস', 'History')}>
              {t('পড়া চালিয়ে যাও', 'Continue reading')}
            </SectionTitle>
            <Grid books={last.slice(0, 5)} />
          </>
        ) : (
          <>
            <SectionTitle icon={BookOpen} href="#books">
              {t('বাছাই করা বই', 'Featured books')}
            </SectionTitle>
            <Grid books={picks} />
          </>
        )}
      </section>
      <Mission />
    </>
  )
}
const clean = (s) =>
  enDigits(s)
    .normalize('NFC')
    .toLowerCase()
    .replace(/[\u200c\u200d]/g, '')
    .replace(/[ী]/g, 'ি')
    .replace(/[-–.,/]/g, ' ')
    .trim()
const ordinal = [
  'প্রাকপ্রাথমিক',
  '১ম',
  '২য়',
  '৩য়',
  '৪র্থ',
  '৫ম',
  '৬ষ্ঠ',
  '৭ম',
  '৮ম',
  '৯ম ১০ম',
  '',
  '১১শ ১২শ',
]
const searchTerms = (b) => {
  const { grade: g, age } = b
  return clean(
    [
      b.title,
      b.alias,
      b.year,
      language('bn').grade(g),
      language('en').grade(g),
      ordinal[g],
      ...(levels[levelOf(g)]?.slice(0, 2) ?? []),
      age ? age + '+ বছর' : 'ক্লাস grade',
      b.id.startsWith('p4s') ? 'গল্প story' : '',
      g === 11 ? 'hsc এইচএসসি' : g === 9 ? 'ssc এসএসসি' : '',
      (b.num === 7 && g >= 6) || (g === 11 && b.num === 4) ? 'ict আইসিটি' : '',
      /বাংলা|চারুপাঠ|সাহিত্য|সপ্তবর্ণা/.test(b.title) ? 'bangla bengali বাংলা' : '',
      /English/.test(b.title) ? 'ইংরেজি' : '',
    ].join(' '),
  )
}
function Catalog({ params }) {
  const { t, num, grade, library } = useApp()
  const lookup = useMemo(() => library.map(searchTerms), [library])
  const years = academicYears(library)
  const [level, setLevel] = useState(
    filters.map(String).includes(params.get('level')) ? params.get('level') : '',
  )
  const [q, setQ] = useState(params.get('q') || '')
  const [cls, setCls] = useState('')
  const [version, setVersion] = useState('')
  const [yr, setYr] = useState(() => {
    const y = enDigits(params.get('year') || '').replace(/-/g, '–')
    return /^20\d\d(?:–\d\d)?$/.test(y) ? y : ''
  })
  if (yr && !years.includes(yr)) years.unshift(yr)
  const [show, setShow] = useState(false)
  const selectLevel = (l) => {
    setLevel(l)
    setCls('')
  }
  const clear = () => {
    selectLevel('')
    setQ('')
    setVersion('')
    setYr('')
  }
  const results = useMemo(() => {
    const terms = clean(q)
      .replace(/class(\d)/g, 'class $1')
      .replace(/ক্লাস(\d)/g, 'ক্লাস $1')
      .split(/\s+/)
    return library.filter(
      (b, i) =>
        (level === '' || levelOf(b.grade) === +level) &&
        (!cls || String(b.grade === 0 ? 'a' + b.age : b.grade) === cls) &&
        (!version || b.version === version || b.version === 'all') &&
        (!yr || String(b.year) === yr) &&
        terms.every((word) => {
          if (/^(?:[1-9]|1[012])$/.test(word))
            return b.grade === (+word === 10 ? 9 : +word === 12 ? 11 : +word)
          return lookup[i].includes(word)
        }),
    )
  }, [q, cls, level, version, yr, library, lookup])
  const classes = ['a4', 'a5', '1', '2', '3', '4', '5', '6', '7', '8', '9', '11'].filter(
    (c) => level === '' || levelOf(+c || 0) === +level,
  )
  function select(label, value, set, opts) {
    return (
      <label className="select">
        <select aria-label={label} value={value} onChange={(e) => set(e.target.value)}>
          <option value="">{label}</option>
          {opts.map(([val, label]) => (
            <option key={val} value={val}>
              {label}
            </option>
          ))}
        </select>
        <ChevronDown size={16} />
      </label>
    )
  }
  return (
    <section className="inner catalog">
      <div className="page-title">
        <h1>{t('বইঘর', 'Library')}</h1>
        <SearchBar text={q} onChange={setQ} />
      </div>
      <div className="tabs">
        {['', ...filters.map(String)].map((i) => (
          <button key={i} className={level === i ? 'chosen' : ''} onClick={() => selectLevel(i)}>
            {i === '' ? t('সব বই', 'All books') : t(...levels[+i])}
          </button>
        ))}
      </div>
      {level !== '' && classes.length > 1 && (
        <div className="classes" role="group" aria-label={t('শ্রেণি', 'Class')}>
          {classes.map((c) => (
            <button
              key={c}
              className={cls === c ? 'selected' : ''}
              aria-pressed={cls === c}
              onClick={() => setCls(cls === c ? '' : c)}
            >
              {grade(+c || 0, c[0] === 'a' ? +c[1] : null)}
            </button>
          ))}
        </div>
      )}
      <div className="filters">
        <h3 aria-live="polite">
          {num(results.length)}
          {t('টি বই', ' books')}
        </h3>
        <button className="filterbtn" onClick={() => setShow(!show)}>
          <SlidersHorizontal size={17} />
          {t('ফিল্টার', 'Filters')}
          {[cls, version, yr].some(Boolean) && ' •'}
        </button>
        <div className={'choices ' + (show ? 'shown' : '')}>
          {level === '' &&
            select(
              t('সব শ্রেণি', 'All classes'),
              cls,
              setCls,
              classes.map((c) => [c, grade(+c || 0, c[0] === 'a' ? +c[1] : null)]),
            )}
          {select(
            t('সব ভার্সন', 'All versions'),
            version,
            setVersion,
            ['bn', 'en'].map((k) => [k, t(...variants[k])]),
          )}
          {select(
            t('সব শিক্ষাবর্ষ', 'All years'),
            yr,
            setYr,
            years.map((k) => [k, num(k)]),
          )}
          {(q || cls || version || yr || level !== '') && (
            <IconButton label={t('সব ফিল্টার মুছো', 'Reset filters')} onClick={clear}>
              <X />
            </IconButton>
          )}
        </div>
      </div>
      {results.length ? (
        <Grid key={[q, cls, level, version, yr].join()} books={results} />
      ) : (
        <div className="empty glass">
          <SearchX />
          <h2>
            {yr && !library.some((b) => String(b.year) === yr)
              ? t(
                  num(yr) + ' শিক্ষাবর্ষের বই এখনও যোগ করা হয়নি',
                  'No books for ' + yr + ' have been added yet',
                )
              : t('কোনো বই পাওয়া যায়নি', 'No books found')}
          </h2>
          <button className="solid" onClick={clear}>
            {t('সব বই দেখো', 'Show all books')}
          </button>
        </div>
      )}
    </section>
  )
}
function Saved({ params }) {
  const { t, recent, saved, setRecent, getBook } = useApp()
  const history = params.has('recent')
  const books = history ? recentList(recent, getBook) : saved.map(getBook).filter(Boolean)
  return (
    <section className="inner">
      <h1>{t('আমার বই', 'My books')}</h1>
      <div className="tabs">
        <a className={!history ? 'chosen' : ''} href="#saved">
          <Bookmark size={17} />
          {t('বুকমার্ক', 'Bookmarks')}
        </a>
        <a className={history ? 'chosen' : ''} href="#saved?recent=1">
          <History size={17} />
          {t('পড়ার ইতিহাস', 'History')}
        </a>
      </div>
      {history && books.length > 0 && (
        <button
          className="clear"
          onClick={() => {
            if (
              confirm(
                t('এই ব্রাউজারের পড়ার ইতিহাস মুছবে?', 'Clear the reading history on this browser?'),
              )
            )
              setRecent({})
          }}
        >
          {t('ইতিহাস মুছো', 'Clear history')}
        </button>
      )}
      {books.length ? (
        <Grid books={books} />
      ) : (
        <div className="empty glass">
          <BookMarked />
          <h2>
            {history
              ? t('এখনও কোনো বই পড়োনি', 'Your reading history is empty')
              : t('এখনও কোনো বুকমার্ক নেই', 'No bookmarks yet')}
          </h2>
          <p>
            {history
              ? t('বই পড়া শুরু করলে এখানে দেখতে পাবে।', 'Start reading to see books here.')
              : t(
                  'বইয়ের ওপর বুকমার্ক চিহ্নে চাপ দিয়ে এখানে রাখো।',
                  'Tap the bookmark on a book to save it here.',
                )}
          </p>
          <a className="solid" href="#books">
            {t('বইঘরে যাও', 'Browse the library')} <ArrowRight size={18} />
          </a>
        </div>
      )}
    </section>
  )
}
function SiteFooter() {
  const { t } = useApp()
  const [website, setWebsite] = useState('')
  useEffect(() => {
    // Company settings never block the library or require the admin service.
    const controller = new AbortController()
    fetch(rawCatalog + 'company.json', { signal: controller.signal, referrerPolicy: 'no-referrer' })
      .then((response) => response.ok && response.json())
      .then((data) => {
        if (!data?.website) return
        const url = new URL(data.website)
        if (url.protocol === 'https:' && !url.username && !url.password) setWebsite(url.href)
      })
      .catch(() => {})
    return () => controller.abort()
  }, [])
  return (
    <footer>
      <div className="footer-nav">
        <Brand />
        <span>{t('সবার জন্য সহজ শিক্ষা', 'Learning made accessible')}</span>
        <a href="#about">
          {t('আমাদের কথা', 'About us')} <ArrowUpRight size={16} />
        </a>
      </div>
      <div className="studio">
        <div>
          <div className="developer">
            Developed by{' '}
            {website ? (
              <a href={website} target="_blank" rel="noopener noreferrer">
                Amar Soft <ArrowUpRight size={15} />
              </a>
            ) : (
              <strong>Amar Soft</strong>
            )}
          </div>
          <p>
            © {new Date().getFullYear()} Amar Soft ·{' '}
            {t(
              'ওয়েবসাইটের ডিজাইন ও সফটওয়্যারের সর্বস্বত্ব সংরক্ষিত।',
              'All rights reserved for the website design and software.',
            )}
          </p>
        </div>
        <div className="studio-contact">
          <b>{t('ওয়েবসাইট সংক্রান্ত যোগাযোগ', 'Website inquiries')}</b>
          <a href="mailto:sojibhossen2121@gmail.com">
            <Mail size={16} />
            sojibhossen2121@gmail.com
          </a>
          <a href="tel:+8801756993440">
            <Phone size={16} />
            +8801756993440
          </a>
        </div>
      </div>
    </footer>
  )
}
function App() {
  const { library, getBook, checking, aliases } = useLibrary()
  const [lang, setLang] = usePref('lang', 'bn')
  const [dark, setDark] = usePref('dark', false)
  const [moving, setMoving] = usePref(
    'motion',
    !matchMedia('(prefers-reduced-motion: reduce)').matches,
  )
  const [saved, setSaved] = usePref('saved', [])
  const [recent, setRecent] = usePref('recent', {})
  const [route, setRoute] = useState(location.hash.slice(1) || 'home')
  const last = useRef(route.startsWith('read/') ? 'books' : route)
  const [path] = route.split('?')
  const book = !checking && path.startsWith('read/') && getBook(path.slice(5))
  const prior = last.current
  if (!path.startsWith('read/')) last.current = route
  const underlying = book ? prior : route
  const [page, pq] = underlying.split('?')
  const { t } = language(lang)
  useEffect(() => {
    function change(event) {
      if (location.hash.startsWith('#read/') && !new URL(event.oldURL).hash.startsWith('#read/')) {
        history.replaceState({ boibelaRead: true }, '')
      }
      setRoute(location.hash.slice(1) || 'home')
    }
    addEventListener('hashchange', change)
    return () => removeEventListener('hashchange', change)
  }, [])
  useEffect(() => {
    document.documentElement.lang = lang
    document.documentElement.dataset.theme = dark ? 'dark' : 'light'
    document.documentElement.dataset.motion = moving ? 'on' : 'off'
    document.title =
      (book ? book.title + ' · ' : '') + t('বইবেলা · এনসিটিবি পাঠ্যবই', 'BoiBela · NCTB textbooks')
    document.querySelector('meta[name=theme-color]').content = dark ? '#171634' : '#e6edff'
  }, [dark, lang, moving, book])
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [underlying])
  useEffect(() => {
    document.body.classList.toggle('reading-now', !!book)
  }, [book])
  const value = {
    library,
    getBook,
    lang,
    setLang,
    dark,
    setDark,
    moving,
    setMoving,
    saved: [...new Set(saved.map((id) => aliases[id] || id))],
    toggle: (id) =>
      setSaved((old) => {
        const ids = [...new Set(old.map((v) => aliases[v] || v))]
        return ids.includes(id) ? ids.filter((v) => v !== id) : [id, ...ids]
      }),
    recent,
    setRecent,
    ...language(lang),
  }
  const base = new URLSearchParams(pq)
  return (
    <Ctx.Provider value={value}>
      <div className="site" inert={book ? true : undefined}>
        <Sky />
        <div className="wrap">
          <Header page={page} />
          <main key={underlying}>
            {page.startsWith('read/') ? (
              <div className="empty glass inner">
                {checking
                  ? t('বই খুঁজছি…', 'Looking up this book…')
                  : t('বইটি এখন পাওয়া যাচ্ছে না।', 'This book is currently unavailable.')}
                <a className="solid" href="#books">
                  {t('বইঘরে যাও', 'Browse books')}
                </a>
              </div>
            ) : page === 'books' ? (
              <Catalog params={base} />
            ) : page === 'saved' ? (
              <Saved params={base} />
            ) : page === 'about' ? (
              <div className="inner">
                <Mission full />
              </div>
            ) : (
              <Home />
            )}
          </main>
          <SiteFooter />
        </div>
      </div>
      {book && (
        <Suspense fallback={<div className="reader loading">{t('বই খুলছে…', 'Opening book…')}</div>}>
          <Reader key={book.id} book={book} back={prior} />
        </Suspense>
      )}
    </Ctx.Provider>
  )
}
createRoot(document.getElementById('root')).render(<App />)
