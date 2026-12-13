# RELAX by AISSA

Ticket registration and gate check-in for a two-city music event, built as a static site that talks straight to Firestore.

> This is a cleaned public copy. The service account key, environment files, the generated ticket lists and all attendee data have been removed. Firebase config, the admin PIN and the ticket URL are now read from environment variables.

## Context

RELAX was a music event organised by AISSA for students finishing their 2026 O/L exams. It ran at two venues: Colombo (26 Feb 2026) and Galle (27 Feb 2026).

Tickets were sold as printed cards, each with a QR code. Before the event the holder scans the QR, lands on their own registration page and enters their name, ID number and an emergency contact. At the gate, staff scan the same QR and see whether the ticket is registered, unregistered or already used.

Scale:

- 50,000 ticket codes generated (25,000 per city)
- 40,000 sent to the printer (25,000 Colombo, 15,000 Galle)
- One Firestore document per ticket

## Design decisions

### 1. No app server at all

The whole thing is a Vite build: one `index.html` and one JS bundle. `package.json` has only `dev`, `build` and `preview`. There are no API routes and no Cloud Functions. The browser reads and writes Firestore directly through the Firebase web SDK (`services/ticketService.ts`).

The only code with admin rights is in `scripts/`, and it runs once, from a laptop, with a service account key. That is where tickets are generated and uploaded.

Why: the traffic is spiky. Thousands of people scan their tickets on the same evening, and the gate traffic arrives in a burst. Static files on a CDN don't care about that, and Firestore scales on its own. There is no server of mine to size, pay for or watch fall over. This is how I build most of my sites.

What it costs:

- The Firebase web config is in the bundle. That is normal for Firebase, but it means anyone can talk to the database with the same rights as the app.
- Every check in the UI (ticket status, the admin PIN) runs in the browser and can be skipped with devtools. The real rules have to live in Firestore security rules. Those rules are not in this repo; see Status.

One thing I did not do: ship the ticket list as static data. `tickets.json` is 6 MB and never goes near the bundle. Putting it there would hand every valid code to anyone who opened the JS file. The browser only ever asks Firestore for the one code in its URL.

### 2. The ticket is an unguessable URL

Each ticket is a 12-character code from `[a-z0-9]`, built from `crypto.randomBytes` (`generateUniqueCode` in `scripts/seedTickets.js`). The QR encodes `TICKET_BASE_URL + code`, for example `https://your-site/?t=abc123...`.

There are no user accounts and no login. Holding the code is the permission.

Why: tickets were sold on paper. The buyer has no account and no app. A phone camera opens the URL and they are on their own page. 36^12 is about 4.7 x 10^18, so with 50,000 live codes a random guess has roughly a 1 in 10^14 chance of hitting one.

### 3. The code is the document ID

The code is used as the Firestore document ID in the `tickets` collection. So every operation is a single get or update by key:

| Action | Firestore cost |
| --- | --- |
| Attendee opens their link | 1 read |
| Attendee registers | 1 write |
| Gate scan | 1 read |
| Mark as entered | 1 write |

No queries, no indexes, no listing. The load is spread over 50,000 separate documents, and there is no shared counter or stats document that every request would hit. Firestore handles that pattern well. Even if all 25,000 Colombo tickets came through the gate in two hours, that is about 3 or 4 lookups a second, each on a different document.

### 4. Generate everything up front, upload in batches of 500

`scripts/seedTickets.js` creates all 50,000 tickets offline with status `open`, writes `tickets.json` and a print CSV, and with `--upload` pushes them to Firestore with batched writes of 500 (the Firestore limit per batch).

Why: the printer needed final codes before the event. So the site never creates tickets. It only moves an existing ticket from one state to the next.

### 5. The upload can resume

`scripts/resume_upload.js` skips the first `RESUME_FROM` tickets and uploads the rest. The original run stopped at exactly 20,000.

My reading of that number: 20,000 writes a day is the Firestore free tier limit, so the upload was simply finished the next day instead of upgrading the plan. The batches use `set` with the same data from `tickets.json`, so re-sending an overlap is harmless.

### 6. Mint more than you print

All 50,000 codes went into Firestore, but `scripts/generate_clean_csv.js` takes only the first 40,000 for the printer (25,000 Colombo and 15,000 Galle, because the list is ordered by city).

Why: the print numbers were settled after the codes were already uploaded. Slicing the existing list was cheaper than regenerating and re-uploading, which would have cost another day of write quota. The 10,000 spare Galle codes are still valid `open` documents.

### 7. Print through mail merge

`scripts/generate_qr_images.js` writes a 300 px PNG per ticket (black on white, 1-module margin) with the city in the file name, plus `FINAL_MAIL_MERGE.csv` that lists the absolute path of each image.

Why: Word and most print shops can do a mail merge from a CSV with image paths. No ticketing platform, no paid QR service, and nothing leaves the laptop until the files go to the printer.

### 8. One QR, two readers

The same printed QR works for both sides. A phone camera opens it as a URL. The gate scanner inside the app takes the raw value and keeps only what comes after `?t=` (`onScan` in `AdminPortal`, `App.tsx`). `getTicket` also strips any trailing query string. If a QR is damaged, staff can type the code.

### 9. Bind the person at registration, not at sale

A ticket is anonymous until someone registers it with a name, ID type and number, and an emergency contact. At the gate, staff see the name and ID number and check them against a physical ID. Students without a NIC could bring their O/L admission card.

Why (from the terms shown in the app): it makes resale and lending of printed tickets less useful, and it gives the organisers an emergency contact for every attendee, most of whom are school leavers.

### 10. All state lives on the ticket

A ticket goes `open` -> `registered` -> `scanned`, stored on its own document with `registeredAt` and `scannedAt`. Both timestamps use `serverTimestamp()`, so a gate phone with the wrong clock can't record a wrong entry time.

### 11. One app, hidden gate mode

Attendees and gate staff use the same URL. Tapping the footer five times within a second opens a PIN prompt that unlocks the gate screen with the camera scanner. One deploy, and staff use their own phones.

This only hides the screen from casual visitors. It is not security; see Status.

## How it works

1. `node scripts/seedTickets.js --upload` generates the codes and loads them into Firestore as `open`.
2. `generate_clean_csv.js` picks the tickets to print. `generate_qr_images.js` makes the QR images and the mail merge CSV.
3. Tickets are printed and sold.
4. The buyer scans the QR. The app reads `?t=`, fetches that one document and shows the registration form.
5. On submit the document is updated to `registered` with the attendee's details.
6. At the gate, staff scan the QR in gate mode. Green means registered, yellow means not registered yet, red means already used. "Mark as entered" sets it to `scanned`.

## Stack

- React 19, TypeScript, Vite 6
- Firebase JS SDK 11 (Firestore only)
- `@yudiel/react-qr-scanner` for the gate camera
- Tailwind via CDN, `lucide-react` icons
- Node scripts with `firebase-admin` and `qrcode`

## Running it locally

You need Node 20.6 or newer (for `--env-file`) and your own Firebase project with Firestore enabled.

```
npm install
cp .env.example .env.local    # fill in the values
npm run dev                   # http://localhost:3000
```

Variables, all listed in `.env.example`:

- Web app: `VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_AUTH_DOMAIN`, `VITE_FIREBASE_PROJECT_ID`, `VITE_FIREBASE_STORAGE_BUCKET`, `VITE_FIREBASE_MESSAGING_SENDER_ID`, `VITE_FIREBASE_APP_ID`, `VITE_ADMIN_PIN`
- Scripts: `GOOGLE_APPLICATION_CREDENTIALS` (path to a service account key, kept outside the repo), `TICKET_BASE_URL`, and optional `TICKETS_JSON`, `TICKETS_PRINT_CSV`, `PRINTER_LIST_CSV`, `QR_OUTPUT_DIR`, `MAIL_MERGE_CSV`, `RESUME_FROM`, `PRINT_LIMIT`

Scripts write to `./data/` by default, which is gitignored:

```
node --env-file=.env.local scripts/seedTickets.js            # files only
node --env-file=.env.local scripts/seedTickets.js --upload   # files + Firestore
node --env-file=.env.local scripts/generate_clean_csv.js
node --env-file=.env.local scripts/generate_qr_images.js
```

`seedTickets.js` makes 50,000 tickets by default. Change `TOTAL_TICKETS` and `SPLIT` at the top before trying it. `samples/` has a three-ticket example of `tickets.json` and the printer CSV with fake codes, so you can see the shape.

## Structure

```
App.tsx                    all views: landing, registration, gate mode
components/Components.tsx  Button, Input, Select, Modal
services/ticketService.ts  the three Firestore calls
types.ts                   Ticket and form types
scripts/
  seedTickets.js         generate codes, optional upload
  resume_upload.js       finish an interrupted upload
  generate_clean_csv.js  pick the tickets to print
  generate_qr_images.js  QR PNGs + mail merge CSV
samples/                 fake example data
```

## Status

Built for a single event in February 2026. It is published as a reference, not as a maintained product. Things I would fix before using it again:

- **Firestore rules are not in this repo.** With no server, they are the only real protection. They need to allow `get` by ID but never `list`, allow `open` -> `registered` with only the registration fields, and stop anyone else from changing a registered ticket.
- **Gate mode has no real auth.** The PIN is checked in the browser, so rules can't tell staff from attendees, and anyone with a code could mark it `scanned` from the console. Firebase Auth for staff accounts would fix that.
- **No transactions.** Registration and check-in read, then write. Two gates scanning the same ticket at the same moment could both show green. A Firestore transaction that checks the status would close that.
- A registered ticket's page shows the holder's name and ID number to anyone who has the link.
- The manual entry box displays text in upper case but codes are lower case and Firestore IDs are case sensitive, so typed codes in capitals fail. The alphabet also mixes `0`/`o` and `1`/`l`.
- The gate screen needs a connection. There is no offline cache.
- On the free plan Firestore allows 20,000 writes a day. One busy gate day goes over that, so the event needs the paid plan or a split across days.
- Leftovers from the Google AI Studio template: the import map and Tailwind CDN in `index.html`, missing `/index.css` and `/vite.svg`, the "Online" badge on the gate screen is static, and the test-code buttons point at documents the seed script does not create. `firebase-admin` should be a dev dependency, and the QR scanner package is pinned to `latest`.
