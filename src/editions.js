// A null entry removes a book. A link retires it only after the new PDF has been indexed.
export function editions(books, links) {
  const index = new Map(books.map((b) => [b.id, b]))
  const hidden = new Set()
  const aliases = {}
  for (const [id, target] of Object.entries(links)) {
    if (!index.has(id)) continue
    if (target === null) {
      hidden.add(id)
      continue
    }
    if (!index.has(target)) continue
    let to = target
    const seen = new Set([id])
    while (!seen.has(to) && index.has(links[to])) {
      seen.add(to)
      to = links[to]
    }
    if (seen.has(to)) continue
    hidden.add(id)
    if (links[to] !== null) aliases[id] = to
  }
  return { hidden: [...hidden], aliases }
}
export function academicYears(books, current = new Date().getFullYear()) {
  const years = new Set([String(current), String(current + 1), String(current + 2)])
  for (const b of books) if (b.year) years.add(String(b.year).replace(/-/g, '–'))
  return Array.from(years).sort((a, b) => b.localeCompare(a))
}
