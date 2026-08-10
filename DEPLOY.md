# Deploying the game store site to Firebase Hosting

Target URL: **https://dpopulargamestore.web.app**
(Firebase also gives you `https://dpopulargamestore.firebaseapp.com` — same site.)

Everything in this repo is already configured. What is left are the steps that
need your Google account, which have to be run from your own machine.

---

## Step 1 — Create the Firebase project

1. Go to <https://console.firebase.google.com> and click **Create a project**.
2. Project name: `D Popular Game Store`.
3. **This part matters:** under the name, the console shows the *Project ID* it
   is about to use, with an ✏️ edit link. Set it to exactly:

   ```
   dpopulargamestore
   ```

   The project ID is what becomes `dpopulargamestore.web.app`. It is globally
   unique and **cannot be changed after the project is created** — so get it
   right here.

   If the console says the ID is taken, someone else has it. Pick the next best
   (`dpopulargamestorett`, `dpopulargames`, …) and update the `default` value in
   `.firebaserc` to match.

4. Google Analytics is optional — you can turn it off.
5. Stay on the free **Spark** plan. A static site like this will not come close
   to the limits (10 GB storage, 360 MB of traffic per day).

You do **not** need to click through "Add an app" or Hosting setup in the
console — the CLI below handles it.

## Step 2 — Install the CLI and log in

```bash
npm install -g firebase-tools
firebase login
```

`firebase login` opens a browser window for your Google account. This is why the
deploy cannot be done from the automated session — it needs your sign-in.

## Step 3 — Deploy

From the root of this repo (the folder containing `firebase.json`):

```bash
firebase deploy --only hosting
```

That is it. The CLI prints:

```
Hosting URL: https://dpopulargamestore.web.app
```

Every later update is the same one command — no build step, nothing to compile.

---

## Before you send the link to clients

The site is live the moment you deploy, but two things still hold placeholder
content (both explained in `dpopular-game-store/README.md`):

1. **`assets/js/config.js`** — WhatsApp number, phone, email, hours, service area.
   Until the WhatsApp number is real, the booking form sends enquiries nowhere.
2. **`assets/js/data.js`** — the 45 games are realistic examples, not the real
   inventory.

Change them, run `firebase deploy --only hosting` again, done.

---

## What the config does

`firebase.json` at the repo root:

- **`"public": "dpopular-game-store"`** — only that folder is published. The
  Python scripts in this repo are never uploaded.
- **`"cleanUrls": true`** — visitors see `dpopulargamestore.web.app/games`
  instead of `/games.html`. Old-style `.html` links still work; they redirect.
- **`404.html`** — a branded "page not found" page instead of Firebase's default.
- **Cache headers** — pages are always revalidated, and the JS files (which hold
  the games and your contact details) are cached for only 5 minutes, so edits
  show up almost immediately. Images are cached for a week, for speed.

`.firebaserc` holds the project ID, so you never have to pass `--project`.

---

## Optional extras

### A real domain

`.web.app` is fine, but `dpopulargamestore.com` (about US$10–15/year) reads
better on a flyer or an Instagram bio. Once you own one:
Firebase Console → Hosting → **Add custom domain**, follow the DNS instructions.
HTTPS is issued automatically and free.

### Deploy automatically on every push

Run `firebase init hosting:github` once. It creates a GitHub Actions workflow and
stores a deploy key in the repo secrets, after which pushing to the main branch
publishes the site by itself. Optional — the one-line `firebase deploy` is
perfectly fine for a site that changes a few times a year.

### Preview before going live

```bash
firebase hosting:channel:deploy preview
```

Gives a temporary URL that expires in 7 days — useful for showing the owner a
change before customers see it.
