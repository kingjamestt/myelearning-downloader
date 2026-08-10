# Handoff — D' Popular Game Store website

Context transfer for continuing this project in a fresh Claude Code session on a
local machine. Everything described here is committed and pushed.

- **Repo:** `kingjamestt/myelearning-downloader`
- **Branch:** `claude/game-store-website-14l8cf` (not merged, no PR opened)
- **Site folder:** `dpopular-game-store/`
- **Target URL:** `https://dpopulargamestore.web.app` (Firebase Hosting, not yet deployed)

To pick up, clone the repo and check out that branch:

```bash
git clone https://github.com/kingjamestt/myelearning-downloader.git
cd myelearning-downloader
git checkout claude/game-store-website-14l8cf
```

---

## 1. What this is

A website for a game rental and event hosting business in Trinidad & Tobago. The
owner sends clients one link; from it they can see every game, browse by
occasion, build their own package, and book a date.

Three booking paths, all through one form: **rent games**, **have an event
hosted**, or **just ask a question**.

Built as plain HTML/CSS/JS — no framework, no build step, no server, no database.
Open `dpopular-game-store/index.html` in a browser and it works. This was
deliberate: the owner is not a developer and needs to edit their own games list.

### Note on the repo

This repo's original contents are unrelated Python scripts (`download_moodle.py`,
`lokjack_cli.py`) — a Moodle downloader. The website was added as a separate
self-contained folder. Moving it to its own repo later is clean: move
`dpopular-game-store/`, `firebase.json`, `.firebaserc`, `DEPLOY.md`, and change
`"public"` in `firebase.json` if the folder name changes.

---

## 2. Current state

### Done and verified

- All four pages built and working
- Catalogue with search, category/type/setting filters, sorting, detail modal
- Package builder (add games while browsing, list survives page navigation)
- Booking form with validation and WhatsApp/email delivery
- Branded 404 page
- Firebase Hosting config, tested against the hosting emulator
- Responsive down to 390px, no horizontal scroll, keyboard-accessible

Verified in a real browser (Playwright): filters, search, empty state, add/remove
games, modal, cross-page persistence, form validation, the generated WhatsApp
message, mobile nav. Verified against `firebase emulators:start --only hosting`:
routing, clean-URL redirects, relative links, the 404 page, all cache headers.

### Not done — these block go-live

1. **Contact details are fake.** `dpopular-game-store/assets/js/config.js` has
   `whatsapp: "18680000000"`, a placeholder phone and email. **Until the WhatsApp
   number is real, every booking submission goes nowhere.** Values needing the
   real thing are marked `<< CHANGE ME >>`.
2. **The 45 games are placeholder examples.** Realistic, but invented — they are
   not the store's inventory. They live in
   `dpopular-game-store/assets/js/data.js`.
3. **Firebase project does not exist yet.** See section 6.

Instagram (`instagram.com/d_popular_game_store`) was blocked by the sandbox's
network proxy, so nothing on the site came from the real business — no bio,
photos, prices, real game names or service area. **All copy is written from the
brief and needs the owner's review.** A local session can fetch the page.

### Deliberately not built

- **No prices anywhere.** Pricing was never supplied; the site says "request a
  quote" throughout. If prices are added later, decide first whether they are
  per-game, per-package or per-day — that changes the data model.
- **No payments.** The form is an enquiry, not a checkout.
- **No calendar/availability check.** The owner confirms the date manually. A
  real availability system would need a backend.
- **No photos.** Cards use an emoji per game type as a stand-in.

---

## 3. File map

```
firebase.json                 Hosting config (public dir, clean URLs, cache headers)
.firebaserc                   Firebase project id
DEPLOY.md                     Step-by-step Firebase deployment guide
HANDOFF.md                    This file

dpopular-game-store/
  index.html                  Home: hero, 3 services, categories, FAQ, contact
  games.html                  Full catalogue + filters + package builder
  packages.html               Categories explained side by side
  book.html                   Booking form
  404.html                    Not-found page (uses absolute /asset paths)
  README.md                   Owner-facing guide: how to edit games and contacts
  assets/css/styles.css       Single stylesheet, design tokens in :root
  assets/js/config.js         BUSINESS DETAILS — owner edits this
  assets/js/data.js           CATEGORIES + GAMES — owner edits this
  assets/js/app.js            Shared: nav, config injection, package storage
  assets/js/catalogue.js      games.html only
  assets/js/categories.js     index.html + packages.html category cards
  assets/js/booking.js        book.html only
```

Script load order matters on every page: `config.js` → `data.js` → `app.js` →
page script. `app.js` defines `window.Store`, which the page scripts use.

---

## 4. How it works

### Data model (`data.js`)

Two globals: `window.CATEGORIES` and `window.GAMES`.

A category is `{id, name, icon, short, blurb, goodFor[]}`. Current ids:
`kids`, `adults`, `birthday`, `events`, `honeymoon`, `couples`, `teambuilding`,
`gamenight`.

A game is:

```js
{
  id: "giant-jenga",        // unique slug
  name, type, players, ages, place, space, blurb,
  categories: ["kids", "birthday"],   // many-to-many with CATEGORIES
  adult: true,              // optional — shows an 18+ badge
  hidden: true,             // optional — excluded from the site
}
```

`type` is one of Board | Card | Giant | Outdoor | Arcade | Party | Sports, and
drives both the type filter and the emoji stand-in (`Store.icon`). The category
chips, counts, filters, package cards and booking dropdown are all derived from
these two arrays — nothing is hardcoded in the HTML.

### Config injection (`app.js`)

Contact details appear once in `config.js` and are injected at runtime:

- `data-config="key"` — sets the element's text from `SITE_CONFIG[key]`
- `data-link="whatsapp|tel|email|instagram"` — sets the element's `href`
- `data-year` — current year
- `data-package-count` — nav badge showing package size

The WhatsApp link is built as `https://wa.me/<digits>?text=<prefilled message>`.

### Package builder

`localStorage` key `dpgs.package.v1`, an array of game ids. `window.Store`
(`add/remove/toggle/has/getPackage/clear`) is the only thing that touches it, and
every write fires a `package:change` event on `document`, which the nav badge,
the basket bar and the booking form listen for. That is how the list stays in
sync across pages.

### Booking form

`requestType` is `rental | hosting | enquiry`. Choosing **enquiry** hides and
disables the fieldsets marked `[data-when-booking]` (occasion, date, games), so
`required` does not block a simple question. Validation is custom rather than
native (`novalidate` on the form) so error styling is consistent.

The date input's `min` is today + `minNoticeDays` from config.

On submit it builds a formatted message and:

1. opens WhatsApp with the message pre-typed, and
2. shows a success panel with both a WhatsApp button and an email fallback.

If `formEndpoint` is set in config (a Formspree-style URL), it also POSTs JSON
first. The WhatsApp hand-off still runs if that request fails, so a booking is
never silently lost.

Deep links: `book.html?type=hosting`, `book.html?category=kids`,
`games.html?category=honeymoon` — used by the buttons across the site.

---

## 5. Conventions to keep

- Plain ES5-style JS, IIFE per file, no dependencies, no bundler. Keep it that
  way — the owner must be able to edit `data.js` in Notepad.
- Colours are CSS custom properties in `:root` at the top of `styles.css`.
- The design is dark-only and intentionally so.
- Pages are separate HTML files with duplicated header/footer markup. Duplication
  is accepted here in exchange for having no build step; if a nav item changes,
  change it in all five files (including `404.html`).
- Never put contact details or game data in the HTML — they belong in
  `config.js` / `data.js`.

---

## 6. Deploying (the part still to do)

Full instructions in `DEPLOY.md`. The critical, irreversible bit:

> When creating the Firebase project, edit the **Project ID** to exactly
> `dpopulargamestore` before clicking create. That ID becomes
> `dpopulargamestore.web.app`, it is globally unique, and it cannot be changed
> afterwards. If it is taken, choose another and update `.firebaserc` to match.

Then, from the repo root:

```bash
npm install -g firebase-tools
firebase login              # interactive Google sign-in
firebase deploy --only hosting
```

Free Spark plan is sufficient.

### Firebase config gotcha

`cleanUrls: true` means requests arrive as `/games`, not `/games.html`. Cache
header rules therefore need **both** patterns — there is a `**/*.html` rule and a
separate `/@(index|games|packages|book|404)` rule plus one for `/`. **If you add
a new page, add its clean path to that rule**, or it will fall back to Firebase's
default one-hour cache and edits will appear late for returning visitors.

---

## 7. Testing

Local preview without any tooling: open `dpopular-game-store/index.html`.

To test as it will actually be served (clean URLs, headers, 404):

```bash
# from the repo root — the emulator needs firebase.json in the working directory
firebase emulators:start --only hosting --project demo-dpopular
# then browse http://127.0.0.1:5000
```

That works without being logged in, which makes it a good check before deploying.

There is no committed test suite. Browser checks were done with an ad-hoc
Playwright script covering: category filtering, search, the empty state, add/
remove from the package, the detail modal, persistence into the booking form,
validation on empty submit, the generated WhatsApp message, and mobile at 390px.
Worth recreating if the JS changes much.

---

## 8. Sensible next steps

Roughly in order of value:

1. Get the real WhatsApp number, phone, email, hours and service area into
   `config.js`.
2. Replace the placeholder games in `data.js` with the real inventory, and have
   the owner confirm the category names and descriptions.
3. Fetch the Instagram page for the real bio, tone and any photos; correct the
   copy on the home page to match how the business actually describes itself.
4. Create the Firebase project and deploy.
5. Real game photos: put images in `assets/img/`, then replace the `.thumb`
   emoji block in `catalogue.js` (and the modal) with `<img>` tags named after
   each game's `id`. Worth adding `loading="lazy"`.
6. Consider a custom domain (`dpopulargamestore.com`) — Firebase Console →
   Hosting → Add custom domain, free HTTPS.
7. Optional: Formspree endpoint so bookings also land in an inbox; a real
   OG/social preview image; Google Analytics if the owner wants numbers.

---

## 9. Suggested opening message for the new session

> I'm continuing work on the D' Popular Game Store website in this repo, on
> branch `claude/game-store-website-14l8cf`. Read `HANDOFF.md` first for full
> context, then `DEPLOY.md`. I want to <your goal here — e.g. "put in the real
> contact details and deploy to Firebase" / "replace the placeholder games with
> the real list" / "add real photos to the game cards">.

Commit and push to that same branch; nothing has been merged to `main` yet.
