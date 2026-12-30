import { writeFileSync } from 'node:fs'
import { source } from '../src/storage.js'
import originals from '../src/library.json' with { type: 'json' }
import additions from '../catalog/books.json' with { type: 'json' }
import links from '../catalog/editions.json' with { type: 'json' }
import { editions } from '../src/editions.js'

const hidden = new Set(editions([...originals, ...additions], links).hidden)
const library = [...originals, ...additions]
  .filter((b) => !hidden.has(b.id))
  .sort((a, b) => (a.grade ?? 99) - (b.grade ?? 99) || (a.age || 0) - (b.age || 0))

const site = 'https://boibela-nctb.vercel.app/'
const groups = new Map()
const num = (value) => String(value).replace(/[0-9]/g, (d) => '০১২৩৪৫৬৭৮৯'[d])
for (const book of library) {
  const g = book.grade
  const title =
    g == null
      ? 'অন্যান্য বই'
      : g === 0
        ? 'প্রাক-প্রাথমিক · ' + num(book.age) + '+ বছর'
        : g === 9
          ? 'নবম–দশম শ্রেণি'
          : g === 11
            ? 'একাদশ–দ্বাদশ শ্রেণি'
            : ['', 'প্রথম', 'দ্বিতীয়', 'তৃতীয়', 'চতুর্থ', 'পঞ্চম', 'ষষ্ঠ', 'সপ্তম', 'অষ্টম'][g] + ' শ্রেণি'
  if (!groups.has(title)) groups.set(title, [])
  groups.get(title).push(book)
}
let output =
  '# বইবেলা · পাঠ্যবইয়ের তালিকা\n\n[ওয়েবসাইটে যাও](' +
  site +
  ') · ' +
  num(library.length) +
  'টি বই · ' +
  num(library.reduce((v, b) => v + b.pages, 0)) +
  ' পৃষ্ঠা\n\n'
for (const [name, books] of groups) {
  output += '## ' + name + '\n\n| বই | ভার্সন | শিক্ষাবর্ষ | পৃষ্ঠা | PDF |\n|---|---|---|---:|---|\n'
  for (const b of books)
    output +=
      '| [' +
      b.title.replace(/[|\[\]<>]/g, ' ') +
      '](' +
      site +
      '#read/' +
      b.id +
      ') | ' +
      { all: 'উভয়', bn: 'বাংলা', en: 'ইংরেজি', any: '—' }[b.version] +
      ' | ' +
      (b.year ? num(b.year) : '—') +
      ' | ' +
      num(b.pages) +
      ' | [ডাউনলোড · ' +
      num((b.size / 1048576).toFixed(1)) +
      ' MB](' +
      (b.asset || source(b.id)).replaceAll('(', '%28').replaceAll(')', '%29') +
      ') |\n'
  output += '\n'
}
writeFileSync('BOOKS.md', output.trimEnd() + '\n')
