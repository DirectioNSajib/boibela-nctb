import test from 'node:test'
import assert from 'node:assert/strict'
import { editions, academicYears } from '../src/editions.js'
const books = [
  { id: 'old', year: 2026 },
  { id: 'hsc', year: '2026–27' },
  { id: 'new', year: '2027' },
  { id: 'latest', year: '2028' },
]
test('the next two calendar years and dated sessions never merge', () => {
  assert.deepEqual(academicYears(books.slice(0, 2), 2026), ['2028', '2027', '2026–27', '2026'])
  assert.ok(academicYears(books, 2028).includes('2030'))
  assert.ok(academicYears([{ year: '2033–34' }], 2028).includes('2033–34'))
})
test('deleting and restoring works for originals and indexed uploads', () => {
  assert.deepEqual(editions(books, { old: null, new: null }).hidden, ['old', 'new'])
  assert.deepEqual(editions(books, {}).hidden, [])
})
test('switch only when a new edition is indexed, preserve previous links through later years', () => {
  const changes = { old: 'new', new: 'latest' }
  assert.deepEqual(editions(books.slice(0, 2), changes), { hidden: [], aliases: {} })
  assert.deepEqual(editions(books.slice(0, 3), changes), { hidden: ['old'], aliases: { old: 'new' } })
  assert.deepEqual(editions(books, changes), {
    hidden: ['old', 'new'],
    aliases: { old: 'latest', new: 'latest' },
  })
  assert.deepEqual(editions(books, { ...changes, latest: null }), {
    hidden: ['old', 'new', 'latest'],
    aliases: {},
  })
  assert.deepEqual(editions(books, { old: 'new', new: 'old' }).hidden, [])
})
