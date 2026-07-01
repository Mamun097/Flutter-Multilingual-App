# Flutter Multilingual Demo App

A Flutter Android app paired with a Node.js backend demonstrating server-driven internationalisation (i18n). Translations live as JSON files on the server and are fetched at runtime — nothing is bundled into the app. A separate React admin panel allows non-developers to add, edit, and manage languages through an AI-assisted workflow.

---

## What this project does

Most multilingual apps bundle their translations at build time. If you need to fix a typo in French, you rebuild and redeploy the app. This project takes a different approach: the Flutter app fetches translations from a server on demand, caches them locally for the session, and keeps them fresh in the background. Adding a new language or disabling an existing one is a server-side change only — the app picks it up on next launch with no code change.

The admin panel extends this further: a React web interface lets an admin enter a language name, generate an AI translation draft, edit it line by line, and publish it directly to the server — from which the Flutter app will automatically pick it up.

---

## Repository structure

```
Flutter-Multilingual-App/
├── server/                      # Node.js + Express backend (shared by app and admin)
│   ├── server.js
│   ├── languages.json           # manifest of supported languages
│   ├── locales/                 # one JSON file per language
│   │   ├── en.json
│   │   ├── bn.json
│   │   ├── ar.json
│   │   ├── fr.json
│   │   └── hi.json
│   ├── routes/
│   │   └── admin.js             # admin-only protected routes
│   ├── middleware/
│   │   └── adminAuth.js         # JWT verification middleware
│   └── .env                     # credentials — never committed
│
├── admin/
│   └── frontend/                # React admin panel (Vite)
│       └── src/
│           ├── App.jsx
│           ├── api.js
│           ├── utils.js
│           └── components/
│               ├── LoginForm.jsx
│               ├── AddLanguageForm.jsx
│               ├── ReviewPanel.jsx
│               └── ManageLanguages.jsx
│
├── lib/                         # Flutter app source
│   ├── main.dart
│   ├── locale_service.dart      # HTTP fetch + in-memory cache
│   ├── locale_provider.dart     # app-wide state, RTL flag, t() helper
│   └── theme/
│       ├── app_colors.dart
│       ├── app_fonts.dart       # script-aware font selection
│       └── app_spacing.dart
│
├── assets/fonts/                # bundled fonts (Poppins, Noto Sans Bengali/Arabic/Devanagari)
├── pubspec.yaml
└── README.md
```

---

## Prerequisites

| Tool | Version | Check |
|---|---|---|
| Flutter SDK | 3.x stable | `flutter --version` |
| Dart | included with Flutter | `dart --version` |
| Node.js | 18+ | `node --version` |
| npm | 8+ | `npm --version` |
| Android SDK + emulator or device | API 33+ | `flutter doctor` |
| Git | any recent | `git --version` |

For the admin panel frontend only, Node.js 22 is recommended (Vite requires it). Use [nvm](https://github.com/nvm-sh/nvm) if your system Node is older:

```bash
nvm install 22
nvm use 22
```

---

## Phase 1 — Flutter App

### 1. Clone the repository

```bash
git clone git@github.com:Mamun097/Flutter-Multilingual-App.git
cd Flutter-Multilingual-App
```

### 2. Start the backend server

```bash
cd server
npm install
node server.js
```

The server starts on `http://localhost:3000`. Quick sanity check:

```bash
curl http://localhost:3000/languages
curl http://localhost:3000/locales/en
```

Both should return JSON. Leave this terminal running.

### 3. Start an Android emulator or connect a device

```bash
flutter emulators --launch <emulator_id>
# or connect a physical device with USB debugging enabled
flutter devices
```

### 4. Run the Flutter app

From the project root (not inside `server/`):

```bash
flutter pub get
flutter run
```

First build takes 3–5 minutes. Subsequent runs are much faster.

> **Networking note:** the app connects to `http://10.0.2.2:3000`, not `localhost:3000`. `10.0.2.2` is Android's emulator alias for the host machine's localhost. If running on a physical device, change this to your machine's LAN IP in `lib/locale_service.dart` and ensure the device is on the same network.

### Trying it out

| Action | What to observe |
|---|---|
| Switch languages via dropdown | First switch per language: `[Cache MISS]` in terminal. Repeat: `[Cache HIT]` — instant |
| Switch to Arabic | Entire layout mirrors to RTL automatically |
| Stop the server, switch language | Retry screen appears instead of a freeze or crash |
| Edit any value in `server/locales/*.json` | Background freshness check picks it up silently |
| Home button → resume app | `[Lifecycle]` log fires, freshness re-check runs |
| `curl http://localhost:3000/locales/xx` | Server rejects with 400 — whitelist working |

### How it works

```
App starts
  └─ GET /languages  ────────────────► server returns languages.json manifest
  └─ GET /locales/en ────────────────► server returns en.json
  └─ prefetch bn, ar, fr, hi silently in background

User switches language
  └─ cached? ──── yes ──► render instantly
              └── no  ──► GET /locales/:lang ──► cache ──► render

App resumes from background
  └─ If-Modified-Since check ──► 304 (no change) or 200 (update cache silently)
```

Key details:
- Language list and RTL flag come from `languages.json` — nothing hardcoded in the app
- Fonts for Bangla, Arabic, and Hindi are physically bundled in `assets/fonts/` via `pubspec.yaml` — no system font dependency
- The `active` flag in the manifest controls dropdown visibility without an app update
- All server requests go through whitelist validation and rate limiting

---

## Phase 2 — Admin Panel

The admin panel is a React web app backed by protected routes on the same Node.js server. It lets an admin add new languages through an AI-assisted review workflow, and manage existing languages.

### 1. Configure the server

Create `server/.env` (if it doesn't already exist — this file is gitignored):

```
ADMIN_USERNAME=admin
ADMIN_PASSWORD=changeme123
JWT_SECRET=any_long_random_string_here
GROQ_API_KEY=your_groq_api_key_here
```

Get a free Groq API key at [console.groq.com/keys](https://console.groq.com/keys) — no billing required.

Restart the server after creating `.env`:

```bash
cd server
node server.js
```

### 2. Start the admin frontend

In a new terminal:

```bash
nvm use 22        # if using nvm
cd admin/frontend
npm install
npm run dev
```

Opens at `http://localhost:5173`.

### 3. Log in

Use the credentials from `server/.env`. The session persists across page refreshes via a JWT stored in `localStorage`.

### Add Language tab

1. Enter the language name (e.g. "Swahili") and its ISO 639-1 code (`sw`)
2. Check "Right-to-left script" if applicable (e.g. Arabic, Urdu)
3. Click **Generate draft** — the server calls the Groq AI API with the English source as reference and returns a full translation draft
4. Review the side-by-side table (English on the left, AI draft on the right)
5. Click any field in the draft column to edit it inline — the AI output is a starting point, not final
6. Click **Approve & Publish** — the server writes `server/locales/sw.json` and adds the entry to `languages.json`
7. Restart the Flutter app (or wait for the background freshness check) — the new language appears in the dropdown automatically

### Manage Languages tab

- View all languages with their code, script direction, and current status
- **Activate / Deactivate** any language (except English) — the Flutter app's dropdown reflects this on next launch
- **Remove** any language (except English) — triggers a confirmation dialog, then deletes the locale file and removes the manifest entry permanently

### Admin API overview

| Endpoint | Auth | Purpose |
|---|---|---|
| `POST /admin/login` | None | Returns a JWT (2hr expiry) |
| `GET /admin/me` | JWT | Verify a stored token is still valid |
| `GET /admin/source/en` | JWT | Returns English locale as review reference |
| `POST /admin/generate-draft` | JWT | Calls Groq API, returns AI translation draft |
| `POST /admin/approve` | JWT | Saves locale file, updates manifest |
| `GET /admin/languages` | JWT | Returns full manifest for the manage tab |
| `PATCH /admin/languages/:code/status` | JWT | Toggle active/inactive |
| `DELETE /admin/languages/:code` | JWT | Remove language and locale file |

All admin routes require a valid JWT in the `Authorization: Bearer <token>` header. English (`en`) is protected at the server level — status toggle and delete both return 403.

---

## Troubleshooting

**App hangs or shows "could not reach server"**
The Node.js server isn't running or crashed. Check the server terminal and restart with `node server.js`.

**Emulator not detected by `flutter devices`**
Make sure the emulator has fully booted to the Android home screen. KVM must be enabled on Linux for acceptable performance — see `flutter doctor` for guidance.

**Bangla / Arabic / Hindi shows empty boxes**
Font files are missing from `assets/fonts/` or not registered in `pubspec.yaml`. Run `flutter pub get` and do a full restart (not just hot reload).

**Admin panel: "AI draft is missing expected keys"**
The Groq model returned a partial response. This is rare with `llama-3.3-70b-versatile` but can happen — just click Generate draft again.

**Admin panel: `npm run dev` gives "vite not found"**
Run `npm install` inside `admin/frontend/` first. Also confirm you're on Node 22+ (`nvm use 22`).

**Admin panel: 401 on all requests after page refresh**
The JWT has expired (2hr limit). Log out and log in again.

---

## Known limitations

- Server security is suitable for a demo — whitelist + rate limiting + JWT auth. Not hardened for public internet exposure.
- No persistent database — all data is flat JSON files on disk.
- AI translations are generated by `llama-3.3-70b-versatile` via Groq. Quality is good but human review before publishing is strongly recommended, especially for scripts with complex orthography.
- Admin panel tested on Chrome and Firefox; not tested on mobile browsers.

---

## Project status

- ✅ Phase 1 — Core Flutter app with server-driven i18n, caching, RTL, font bundling, freshness checks
- ✅ Phase 2 — AI-assisted admin panel with add, edit, approve, and manage language workflows