# NoteVault

**A college library for notes and previous year question papers, with OCR search and an AI tutor.**

Good notes get scattered across WhatsApp groups and are lost every year. NoteVault keeps them in one place, organised by college, department, semester and subject. It reads uploaded pages so handwriting becomes searchable, explains the parts that are hard to read, and helps students pick what to study.

Built with **React + Vite + Firebase + Tesseract.js (OCR) + Google Gemini (AI)** in a fluid **nanotech-suit interface**.

![Library](docs/library.png)

## Features

### Library
- Upload photos or PDFs of **notes, question papers, lab manuals, assignments and syllabi**
- Browse by **college → department → semester → subject**; filtered views have shareable links
- Search **inside the pages**, with the matching line shown on each card
- Upvotes, downloads, a personal shelf, reporting, and a contributor leaderboard

### Reading hard-to-read notes
- **Readability check** on every page (faint writing, dark photo, blur)
- **Page filters:** Clarity (lifts shadows and faint pencil), Ink (black on white) and Night
- **OCR on the device** with Tesseract (English, plus Tamil, Hindi, Telugu or Malayalam)
- **AI deep read** of handwriting. Unreadable words are marked `[unclear]` instead of guessed

![Reader](docs/reader.png)

### AI helpers (Gemini)
| Helper | What it does |
|---|---|
| **AI Finder** | Describe what you need; get picks with reasons and a short study plan |
| **Tutor** | Explains a note or a single page, answers follow-ups, reads aloud |
| **Languages** | English, Tamil, Hindi, Telugu, Malayalam, Kannada, Tanglish |
| **Practice** | Flashcards and a quiz made from the note |
| **Exam Lab** | Finds topics that repeat across previous year papers |
| **Auto catalogue** | Suggests title, subject, summary, topics and likely questions |

Without an AI key, the Finder and Exam Lab still work using keyword matching.

### Customisation
10 suits (including two light modes) · custom main and second colours · 4 card styles · 3 shapes · 4 typefaces · neon glow and glass sliders · 6 animated backgrounds with intensity · 4 page transitions · motion levels · grid or list layout · text size · spacing · default page filter · AI language and style · saved looks · shareable look codes · "Surprise me"

## Run it locally

Needs [Node.js](https://nodejs.org) 20 or newer.

```bash
npm install
npm run dev      # http://localhost:5173
```

With no keys it starts in **demo mode**: sample data, stored only in your browser. Any email and password will sign you in.

## Turn on AI (free tier)

1. Create a key at <https://aistudio.google.com/apikey>.
2. Either paste it in the app under **Customise → AI** (stays in your browser), or put `GEMINI_API_KEY=your-key` in a file called `.env.local` and restart.

Free-tier limits are small, and Google may use free-tier content to improve its products, so do not upload private material.

## Go live with Firebase

1. At <https://console.firebase.google.com> create a project.
2. **Authentication → Sign-in method:** enable **Google** and **Email/Password**.
3. **Firestore Database → Create database** (production mode, region `asia-south1`).
4. **Firestore → Rules:** paste [`firestore.rules`](firestore.rules) and **Publish**.
5. **Project settings → Your apps → Web:** copy the config into `.env.local` (see [`.env.example`](.env.example)).

### Where uploaded files are stored

| Mode | Plan needed | Limit per upload |
|---|---|---|
| **Firestore chunks** (default) | Free Spark plan | 10 MB |
| **Firebase Storage** | Blaze (billing account) | 25 MB |

The free plan has about 1 GB of Firestore space and daily read/write limits, which suits a pilot with one college.

To use Firebase Storage: upgrade to Blaze, create the bucket, publish [`storage.rules`](storage.rules), set `VITE_USE_FIREBASE_STORAGE=true`, put your site address in [`cors.json`](cors.json) and apply it with `gsutil cors set cors.json gs://YOUR-BUCKET`.

## Deploy on Vercel

1. Import the GitHub repo at <https://vercel.com/new>.
2. Add the environment variables from `.env.example`. `GEMINI_API_KEY` must **not** start with `VITE_`.
3. Deploy, then add your `*.vercel.app` domain in Firebase under **Authentication → Settings → Authorized domains**.

The shared server key only works for signed-in Firebase users. A demo deployment without Firebase keeps it locked unless you set `ALLOW_ANON_AI=true`, which lets anyone use your quota.

## Push to GitHub

Create an empty repository called `NoteVault` on GitHub (no README, no .gitignore), then run inside this folder:

```bash
git init
git add .
git commit -m "NoteVault v1: notes and question paper library with OCR and AI"
git branch -M main
git remote add origin https://github.com/YASHWANTHSANJAI/NoteVault.git
git push -u origin main
```

`.env.local` is git-ignored, so your keys stay out of the repo.

## How it works

```
photos / PDF ──► quality check ──► OCR (in browser) ──► AI deep read (optional)
                                            │
                                            ▼
                       title, summary, topics, page text, readability
                                            │
                       Firestore ◄──────────┴──────────► search, Finder, Exam Lab
```

```
api/ai.js            Vercel function (keeps the Gemini key on the server)
server/              AI prompts and request handling
src/lib/             data backends, OCR, image filters, search, themes
src/components/      cards, viewer, AI panel, theme drawer, backgrounds
src/pages/           Library, Finder, Upload, Note, Exam Lab, Shelf, Ranks, Profile
firestore.rules      security rules
tests/               run with npm test
```

## Known limits (v1)

- OCR is weak on cursive handwriting and equations; the AI read does better but can still be wrong.
- Search looks at about the first 12,000 characters of each upload, and the library loads up to 1,000 uploads.
- Any signed-in account can read the library. There is no college email restriction yet.
- Download counts can be inflated by a determined user; the AI rate limit is per server instance.
- Reported uploads are hidden after 3 reports; there is no moderator panel yet.

## Roadmap

- College email restriction and a moderator panel
- Deeper two-way linking with [SeniorConnect](https://senior-connect-sigma.vercel.app)
- Offline reading

---

Built by **Yashwanth Sanjai S**, B.Tech ECE, Kalasalingam Academy of Research and Education · [Portfolio](https://yashwanthsanjai.vercel.app) · [LinkedIn](https://www.linkedin.com/in/yashwanth-sanjai-ece)
