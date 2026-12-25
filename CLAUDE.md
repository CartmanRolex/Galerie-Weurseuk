# Galerie Weurseuk — gallery website

Static site of the Galerie Weurseuk (Ngor, Dakar), whose artist is Nalla
Thioye. Live at **https://galerieweurseuk.com/** (GitHub Pages, custom domain
in `CNAME`). Nothing of it runs on this Pi: the clone here is only for editing
and pushing. Not listed on the Pi portal, on purpose.

- GitHub: **CartmanRolex/Galerie-Weurseuk** (renamed from `Nalla-Galerie`; the
  local folder keeps the old name).
- Site texts, user-facing docs and the CMS are in **French**;
  keep it that way. `ORGANISATION.md` (pages and editorial rules) is the
  reference for what each page must contain: read it before changing content
  or structure.

## How it works

Content lives in JSON files; HTML pages are shells with empty mount points.

| JSON | Page(s) | Browser script |
|---|---|---|
| `site.json` (name, menu names, location, phone, email, WhatsApp) | brand, menu + footer of every page | `site.js` |
| `homepage.json` | `index.html` | `home.js` |
| `works.json` (series → works) | `oeuvres.html` | `works.js` + `lightbox.js` |
| `artists.json` | `artistes.html`, one `<slug>.html` per artist (built from the `nalla-thioye.html` shell) | `artists.js` |
| `gallery.json` + `atelier.json` | `galerie.html` (`#atelier`, `#visiter`) | `gallery.js` |
| `customisation.json` | `customisation.html` | `editorial-page.js` (`data-source`) |
| `exposition.json` (`events[]`) (single list; `year` required, dates optional) | `exposition.html` | `editorial-page.js` + `event-status.js` |

- `render-content.js` is **the single renderer** (UMD: `GalleryContent(ctx)` in
  the browser, `require(...)(ctx)` in Node). Change rendering there, never a
  second copy in a page script. `renderEditorial` switches to event cards when
  the page has `events`.
- `atelier.html` and `nalla.html` are kept old URLs that redirect.
- `menu.js`: menu folded behind a button up to 960px wide. The build adds a
  content hash to CSS/JS URLs, and `fraicheur.js` reloads a page once when
  `version.txt` shows it was republished (GitHub Pages caches HTML 10 min).
- `reveal.js`: scroll fade-in (`.rv`). `style.css`: the only stylesheet.
  Fonts from Google Fonts; no framework, no npm, no `package.json`.

### Build and deploy

`node scripts/build-site.js` (Node ≥ 20, nothing to install) copies the repo
to `dist/` (git-ignored), pre-renders every page from the JSON (so the
published HTML works without JS), strips the data scripts, then runs
`scripts/check-site.js`, which **fails the build** on: duplicate ids, a menu
not exactly the 5 same links on every page, a missing local file or anchor,
missing home image, missing exhibitions, works lost between `works.json` and
`oeuvres.html`. Nothing Nalla can type in the CMS may fail the build: a missing
photo or inverted dates only log a warning, duplicate names get a number.

`.github/workflows/publish.yml` runs that build on every push to `main` and
deploys `dist/` to Pages (~30 s). A failed check = nothing published, the old
site stays up: check with `gh run list -R CartmanRolex/Galerie-Weurseuk`.

Always run the build locally before pushing, then `rm -rf dist`.

Event status (À venir / En cours, nothing once past) uses today's date in
`Africa/Dakar`, at build time and again on each visit (`event-status.js`).

### The CMS (Nalla edits the site directly)

`/admin/` = Decap CMS (loaded from unpkg) with `admin/config.yml`. Login goes
through **DecapBridge** (git-gateway, PKCE); the `backend` block is generated
by DecapBridge: do not edit it by hand. Every save is a commit on `main`
authored `wersek Dessiner … via DecapBridge`, uploaded photos go to
`images/`. The DecapBridge site and Nalla's access are managed on the
DecapBridge dashboard.

Consequences:
- **`git pull --rebase` before any work and before pushing**: Nalla commits
  to `main` at any time.
- `config.yml` lists one entry per page, in the site's menu order. Every field
  must have a visible effect (or say so in its hint); remove it otherwise.
- **Every visible text is editable in the CMS**: never hard-code one in the HTML
  or JS. Short words (labels, buttons) live in the `labels` object of the page's
  JSON, folded as « Petits mots de la page »; menu names in `site.json` `menu`.
  Tab titles and Google descriptions derive from each page's title and intro.
  Only date phrasing and work counts are computed.
- A new field in a JSON must be added to `admin/config.yml` too, or the CMS
  cannot edit it (and may drop it on save). Keep field names stable: renaming
  one orphans existing content.
- `admin/index.html` only holds iOS fixes; never style Decap's generated
  classes (it emptied the form on Android once).

## Visual system

`style.css` starts with the shared tokens: colours, one type scale (`--t-*`),
one spacing unit (`--space`, `--gap`) and one 5/7 column axis (`--split`,
heading left, content right). Reuse them instead of adding one-off values.
Labels stay in sentence case. Judge mobile on 375x812 screens, not only on the
absence of overflow. The painted stripe (`--liston`) appears once per
page, under the opening. Catalogue works are never cropped.
`.page-head` holds only `h1` + `.lead` and has the same height on every page.
No button may link to another page of the site (the check enforces it), except the one
on the home page.

## Rules

- Never invent facts: no dimension units, prices, dates, addresses or
  exhibitions that are not in the content. Factual updates are Nalla's, via
  the CMS. A per-event address is not the gallery's permanent address.
- Escape everything through `esc()` (links: `fullUrl()` / `mapUrl()`); only `<em>`/`<strong>` are
  allowed in rich fields (`rich()`).
- The whole repo is published (except `.git`, `dist`, `node_modules`,
  `CLAUDE.md`): no secrets, no private notes in it.
- Images: `images/` (~40 MB). Delete a photo only once no JSON references it
  (the check catches a missing file, not an orphan).

## Git

Identity CartmanRolex
(`167446815+CartmanRolex@users.noreply.github.com`, already in the local
config). Commit and push directly to `main` (pushing = publishing), messages
in English. Only commit your own changes; never rewrite history (Nalla's
commits are on it).
