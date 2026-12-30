import { createHash } from 'node:crypto'
import { createReadStream, existsSync, statSync } from 'node:fs'
import assert from 'node:assert/strict'
import library from '../src/library.json' with { type: 'json' }
import sums from '../checksums.json' with { type: 'json' }

const ids = library.map((b) => b.id)
assert.equal(new Set(ids).size, library.length, 'Book IDs must be unique')
assert.equal(Object.keys(sums).length, library.length)
const local = existsSync('public/books')
for (const book of library) {
  const name = book.id + '.pdf'
  assert.ok(sums[name] && book.pages > 0 && book.size > 0 && book.title, name)
  assert.ok(statSync('public/covers/' + book.id + '.webp').size > 0, 'Missing cover for ' + name)
  if (local) {
    const path = 'public/books/' + name
    assert.equal(statSync(path).size, book.size, 'Length mismatch for ' + name)
    const hash = createHash('sha256')
    for await (const buf of createReadStream(path)) hash.update(buf)
    assert.equal(hash.digest('hex'), sums[name], 'Digest mismatch for ' + name)
  }
}
console.log(
  library.length +
    ' records and covers verified.' +
    (local ? ' All PDF digests match.' : ' No local PDFs to verify.'),
)
