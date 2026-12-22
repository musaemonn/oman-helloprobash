# হ্যালো ওমান — helloomanbangla.com
Eleventy site, Cloudflare Pages project `oman-helloprobash`. Every push to `main` goes live in 1-2 minutes.
- `posts/*.md` — one file per post (`status: draft | publish`). `topic/` — category pages. `search-*.njk` — search index.
- `_includes/ad.njk` — own ads: MusaFly on `travel` + `visa`, Hello Founders on `business`. Keep them light and in English.
- `admin/` — Musa's phone posting app (PWA), `functions/api/` — its back end. He signs in once with his own GitHub token (this repo only, Contents read/write); it is kept in an HttpOnly cookie on his phone. Never ask for it or store it here. Expires after about a year.
- The older form: https://app.pagescms.org/github/musaemonn/oman-helloprobash/main/collection/posts
