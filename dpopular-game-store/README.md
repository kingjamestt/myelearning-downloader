# D' Popular Game Store — website

An information website with an online booking form for a game rental and event
hosting business. Clients get one link, and from it they can:

- browse **every game** in the collection, with search and filters
- see games grouped by **category / package** (kids, adults, birthdays, events,
  honeymoon, couples retreat, team building, game nights)
- **build a custom package** by adding games to a list as they browse
- **book a date** to rent games, to have an event hosted, or just to ask a question

It is plain HTML, CSS and JavaScript — no build step, no server, no database.
Double-click `index.html` to see it work.

---

## ⚠️ Before it goes live — 2 things to change

### 1. Contact details → `assets/js/config.js`

Every value marked `<< CHANGE ME >>` needs the real one:

| Setting | What it is |
|---|---|
| `whatsapp` | WhatsApp number, **digits only with country code**, e.g. `18681234567` |
| `phoneDisplay` | The number as you want it shown, e.g. `(868) 123-4567` |
| `email` | Where email enquiries should go |
| `serviceArea` | Areas you deliver to |
| `hours` | Opening hours |
| `minNoticeDays` | How many days ahead people should book |

Change it once here and it updates on every page.

### 2. The game list → `assets/js/data.js`

**The games currently listed are placeholder examples.** They are there so the
site works and looks finished — replace them with the real inventory. The file
has instructions at the top; each game is a small block you copy and edit:

```js
{
  id: "giant-jenga",              // unique, lowercase, no spaces
  name: "Giant Tumbling Tower",
  type: "Giant",                  // Board | Card | Giant | Outdoor | Arcade | Party | Sports
  players: "2 - 10",
  ages: "6+",
  place: "Indoor / Outdoor",
  space: "Small floor space",
  blurb: "Short description shown on the card.",
  categories: ["kids", "adults", "birthday"],   // which packages it belongs to
},
```

- A game can be in **as many categories as you like** — that is what makes the
  category filters work.
- Add `adult: true,` to flag a game as 18+ (it gets a red badge).
- Add `hidden: true,` to take a game off the site without deleting it.
- Categories themselves are at the top of the same file, so you can rename them,
  reword them, or add new ones. Everything else on the site updates automatically.

---

## How bookings reach you

The form does **not** need a server. When a client submits it:

1. The details are turned into a tidy message.
2. WhatsApp opens with that message already typed, addressed to your number.
3. An **email instead** button is also shown, in case they prefer that.

Nothing is charged on the site — the client sends a request, and you reply with
availability and a quote.

### Optional: also get bookings as an email

If you want a copy landing in your inbox automatically:

1. Make a free form at [formspree.io](https://formspree.io) (or a similar service).
2. Paste the endpoint URL into `formEndpoint` in `assets/js/config.js`:

   ```js
   formEndpoint: "https://formspree.io/f/abcdwxyz",
   ```

The WhatsApp hand-off keeps working as well, so nothing is lost if the email
service is ever down.

---

## Adding real photos

Game cards currently show an emoji standing in for a picture. To use real photos,
put images in `assets/img/` and replace the `.thumb` block in
`assets/js/catalogue.js` with an `<img>` tag pointing at
`assets/img/<the game's id>.jpg`.

---

## Putting it online

This site is set up for **Firebase Hosting** at
`https://dpopulargamestore.web.app`. The config lives at the repo root
(`firebase.json` and `.firebaserc`), and the step-by-step instructions are in
[`../DEPLOY.md`](../DEPLOY.md).

Short version, once the Firebase project exists:

```bash
firebase deploy --only hosting
```

Everything is static, so other hosts work too if you ever want to move — Netlify
or Vercel (drag the folder onto the dashboard), GitHub Pages, or plain FTP to any
web host.

Then send clients the link, and put it in the Instagram bio.

---

## Files

```
index.html          Home — what you do, categories, FAQ, contact
games.html          Full catalogue with search, filters and the package builder
packages.html       The categories explained side by side
book.html           The booking form
assets/css/         One stylesheet (colours are at the top)
assets/js/config.js YOUR CONTACT DETAILS  ← edit this
assets/js/data.js   YOUR GAMES            ← edit this
assets/js/app.js    Shared behaviour (menu, saved package list)
assets/js/catalogue.js  The games page
assets/js/categories.js The category cards
assets/js/booking.js    The booking form
```

The client's chosen games are saved in their own browser, so they can browse on
the games page and the list is still there when they reach the booking form.
