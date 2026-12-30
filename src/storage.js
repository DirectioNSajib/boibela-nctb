export const BLOCK = 512 * 1024
export const releaseBase = 'https://github.com/DirectioNSajib/boibela-nctb/releases/download/'
export const rawCatalog = 'https://raw.githubusercontent.com/DirectioNSajib/boibela-nctb/main/catalog/'
export const coverURL = (b) =>
  b.asset ? rawCatalog + 'covers/' + b.id + '.webp' : '/covers/' + b.id + '.webp'
export const release = 'https://github.com/DirectioNSajib/boibela-nctb/releases/download/books-2026/'
export const source = (id) => release + id + '.pdf'
