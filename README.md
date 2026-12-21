<img src="docs/icon.png" width="64" align="right" alt="">

# Gym Logger

A small, offline-first workout logger for Android and iPhone. Plan workouts,
tick off sets at the gym, and let the weights go up by themselves.

<p>
  <img src="docs/screenshots/home.png" width="200" alt="Home: next workout, last workout and the rotation">
  <img src="docs/screenshots/workout.png" width="200" alt="A workout: plates per side, sets and the rest timer">
  <img src="docs/screenshots/progress.png" width="200" alt="Progress: volume per month and every exercise's trend">
  <img src="docs/screenshots/exercise.png" width="200" alt="An exercise's weight over time">
</p>

## Features

- **Workouts in a rotation** (A, B, …) with sets × reps per exercise; the next
  one is suggested, any one can be started.
- **Tap to log sets**: once for done, again for each missed rep.
- **Automatic progression**: an exercise goes up by its increment when every
  set succeeds; a deload is offered after a long break.
- **Rest timer** that vibrates and dings when rest is over, over your music
  and with the phone locked.
- **Plates per side** for barbell exercises, with the fewest plates (Eleiko
  colours).
- **Log and progress**: every workout, total volume (in tonnes once it grows),
  and per-exercise graphs by month, 3 months, year or all time.
- **OneDrive sync** between devices, or a zip backup to export and import;
  works offline. kg or lb; five themes.

## Themes

Pick one per device in Settings, or *System* to follow the phone's light/dark
mode. Sand is the default.

| Light | Sand | Dark | Black | Monokai |
|:---:|:---:|:---:|:---:|:---:|
| <img src="docs/screenshots/themes/light.png" width="140" alt="Light theme"> | <img src="docs/screenshots/themes/sand.png" width="140" alt="Sand theme"> | <img src="docs/screenshots/themes/dark.png" width="140" alt="Dark theme"> | <img src="docs/screenshots/themes/black.png" width="140" alt="Black theme"> | <img src="docs/screenshots/themes/monokai.png" width="140" alt="Monokai theme"> |

## Your data stays yours

Gym Logger has no server and no account of its own. Your workouts are never
sent to us, because there is nowhere to send them.

- **On your phone first.** Everything is stored on the device and works
  offline. Without signing in, nothing leaves the phone.
- **In your own OneDrive, if you want sync.** Sign in with your personal
  Microsoft account and the app keeps a copy in `Apps/Gym Logger` in *your*
  OneDrive. Other devices you sign in on read the same files. The app talks
  only to Microsoft (sign-in and the OneDrive API), directly from your device.
- **Only its own folder.** The app asks for `Files.ReadWrite.AppFolder`: it
  can read and write its own folder in your OneDrive and nothing else. It also
  reads your account name to show who is signed in.
- **Without OneDrive**, *Settings → Backup* exports everything as a zip file
  you can keep or move to another phone, and imports it there.
- **Yours to keep or remove.** Sign out in Settings, remove the app's access
  on your Microsoft account's [app permissions page](https://account.live.com/consent/Manage),
  or delete the `Apps/Gym Logger` folder. Your sign-in stays on your device
  (in the phone's keychain); it isn't in the files or anywhere else.

The data is plain text, so you can read it, back it up or analyse it with
anything:

| File | Contents |
|---|---|
| `state.json` | Settings, exercises and workouts |
| `sessions.jsonl` | One logged workout per line (lines with `deletedAt` are deletions) |

Weights are stored in grams. The format is described in
[PLAN.md](PLAN.md#storage-format).

## Development

Built with [Expo](https://expo.dev) (React Native + TypeScript) and Expo Router.

```sh
npm install      # also enables the commit-message hook
npm test         # unit tests for the domain logic
npm run typecheck
npx expo start   # press w for the web preview, or scan the QR code with Expo Go
```

Domain logic (progression, plates, deload, sync merging) lives in
`src/domain/` and has no React Native dependencies. Screens are in `src/app/`.

### Building the app

Android APKs are built by GitHub Actions
([workflow](.github/workflows/android.yml)): run *Android APK* from the
Actions tab, or release a version: `cz bump && git push --follow-tags`
creates a tag like `1.2.0`, which is built once and gets the APK (to install
directly) and an app bundle `.aab` (for Google Play) on a GitHub Release. Expo's cloud works too:
`eas build -p android --profile preview`.

Microsoft sign-in and the locked-phone rest alarm need a real build; they
don't work in Expo Go.

### Conventions

Commits follow [Conventional Commits](https://www.conventionalcommits.org/)
(checked by a hook). `cz bump` sets the version and writes
[CHANGELOG.md](CHANGELOG.md) in [Keep a Changelog](https://keepachangelog.com/)
format. The roadmap is in [PLAN.md](PLAN.md).

## License

[MIT](LICENSE)
