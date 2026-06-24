# Flutter Multilingual Demo App

Demo Android app showing server-driven i18n. Translations live as JSON files on a Node.js backend and are fetched by the Flutter app at runtime, instead of being bundled into the app itself.

The point: adding or editing a language is a server-side change only — no app rebuild, no release.

## Stack

- Flutter (Dart) — Android client
- Node.js + Express — serves locale JSON files
- Provider — app-level state management
- SharedPreferences — stores last-fetch timestamps for freshness checks

## How it works

1. App starts, fetches `GET /languages` — the manifest listing supported languages, each with an `rtl` flag and `active` flag
2. App fetches `GET /locales/:lang` for the current language
3. Each fetched language is cached in memory — switching back to it doesn't hit the network again
4. A background `If-Modified-Since` check re-validates the cached language without blocking the UI
5. `rtl: true` languages (Arabic) flip the layout automatically — no per-language UI code

```
Flutter app  --GET /languages-->  Express server  -->  languages.json
             --GET /locales/bn--> Express server  -->  locales/bn.json
             <---- JSON ---------
```

## Project structure

```
server/
  server.js
  languages.json
  locales/
    en.json  bn.json  ar.json  fr.json  hi.json

lib/
  main.dart
  locale_service.dart      # HTTP fetch + cache
  locale_provider.dart     # app state, RTL flag, t() helper
  theme/
    app_colors.dart
    app_fonts.dart         # script-aware font per language
    app_spacing.dart

assets/fonts/              # Poppins, Noto Sans Bengali/Arabic/Devanagari
```

## Setup

### Backend

```bash
cd server
npm install
node server.js
```

Runs on `http://localhost:3000`. Sanity check:

```bash
curl http://localhost:3000/languages
curl http://localhost:3000/locales/bn
```

### Frontend

Make sure an emulator or device is up (`flutter devices`), then:

```bash
flutter pub get
flutter run
```

**Note on networking:** the app points at `http://10.0.2.2:3000`, not `localhost:3000`. `10.0.2.2` is the Android emulator's alias for the host machine's localhost. On a physical device, change this in `lib/locale_service.dart` to your machine's LAN IP, and make sure the phone and server are on the same network.

## Trying it out

- Switch languages — first switch per language is a network fetch (`[Cache MISS]` in the `flutter run` logs), repeats are instant (`[Cache HIT]`)
- Stop the server, switch language — shows a retry screen instead of hanging
- Edit a file in `server/locales/` while the app is running — text updates in the background on the next check, no restart
- Background the app and resume it — triggers a freshness re-check (`[Lifecycle]` log)
- `curl http://localhost:3000/locales/xx` — rejected by the whitelist, doesn't touch the filesystem