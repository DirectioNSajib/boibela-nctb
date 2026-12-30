# বইবেলা · BoiBela

A bilingual reading room for Bangladesh's NCTB textbooks, from pre-primary to higher secondary. Independent educational project. All textbooks and cover artwork belong to NCTB and their respective rights holders. No open licence is claimed for the textbooks.

- [NCTB 2026 catalogue](https://nctb.gov.bd/pages/static-pages/695b97ffc4774958d7b70329)
- [NCTB higher secondary 2026–27](https://nctb.gov.bd/pages/static-pages/6ae03d7be0cf994829342115)
- [Additional curriculum books](https://nctb.gov.bd/pages/static-pages/6922df2c933eb65569e20586)

PDFs are distributed separately as [release assets](https://github.com/DirectioNSajib/boibela-nctb/releases/tag/books-2026). The filenames use stable IDs for the web reader. No sign-in is needed to read or download a book.

## সরাসরি পড়ো

[বইবেলা](https://boibela-nctb.vercel.app/) • [সব বইয়ের নাম ও ডাউনলোড লিংক](BOOKS.md) • [উচ্চ মাধ্যমিক](https://boibela-nctb.vercel.app/#books?level=3)

বইয়ের নাম, বিষয় বা শ্রেণি লিখে খুঁজতে পারো। রিডারে ডান ও বাঁ তীর দিয়ে পৃষ্ঠা বদলাও। পৃষ্ঠা নম্বর লিখে Enter চাপলে সরাসরি সেই পৃষ্ঠায় যাবে। ফোনে স্বাভাবিক জুমে বাঁ বা ডানে সোয়াইপ করেও পৃষ্ঠা বদলানো যায়। তারার বোতাম দিয়ে অ্যানিমেশন বন্ধ করা যায়। বুকমার্ক ও পড়ার ইতিহাস এই ব্রাউজারেই থাকে।

## Run locally

Use Node.js 24 and npm. From this folder run `npm ci`, then `npm run dev`. Open the local address Vite prints. Use `npm run build` and `npm run preview` to test the optimized build. The PDF reader and worker load only when opening a book.

The local project delivered to the owner includes `public/books/`. A fresh GitHub clone uses the same public release as production. To make a complete local mirror, run `gh release download books-2026 -R DirectioNSajib/boibela-nctb --pattern "*.pdf" --dir public/books` in a clean checkout with about 10 GB of free space. Restart Vite after adding the files. Use `npm run verify` to check their size and SHA-256 digests.

## Architecture

- React, Vite, PDF.js, Lucide, locally hosted Noto Sans Bengali and Nunito Sans.
- The library holds 235 owner-supplied PDFs and five higher secondary PDFs from the official NCTB 2026–27 list. Shared textbooks appear under both versions. Classes 9–10 share one set, as do classes 11–12.
- `src/library.json` records the titles, cross-language search terms, classes, years, byte lengths and page counts. The IDs connect the covers, PDFs, bookmarks and reader links.
- `api/block.js` accepts only known book IDs and valid block numbers. It requests a 512 KiB byte range from GitHub Releases and checks the returned range. The browser and Vercel CDN cache the blocks. Full-file downloads go straight to GitHub. The 9.32 GB PDF library stays outside the Vercel deployment and Git history.
- `scripts/library.py` imports the original folder naming convention and renders the covers using PyMuPDF and Pillow. To include the higher secondary books, pass a second argument containing a JSON array with their metadata and a local `path` field for each PDF. `node scripts/index.mjs` builds the browsable GitHub index.
- [Illustration files and generation prompts](ARTWORK.md)

## Publishing updates

For changed PDFs, use new stable IDs or a new release tag and update `src/storage.js` to avoid stale cached blocks. Update the catalogue, checksums and covers together. Keep `public/books` out of the Git and Vercel uploads. Deploy with the Vercel CLI from this directory using `vercel deploy --prod` after selecting the correct account and project.
