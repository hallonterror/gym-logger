# Gym Logger — plan

A small personal app for logging gym workouts. One codebase for Android and
iPhone; Android is the main target for now.

## Stack

| Concern        | Choice                                   | Why |
|----------------|------------------------------------------|-----|
| App framework  | Expo (React Native) + TypeScript         | One codebase for Android and iOS; runs in Expo Go on a phone without a build |
| Navigation     | Expo Router (`src/app/`)                 | File-based routes, Expo's default |
| Storage        | JSON/JSONL files via `expo-file-system`  | Local-first, trivially parseable and exportable, easy to mirror to the cloud |
| Sync           | OneDrive app folder via Microsoft Graph (`expo-auth-session`, PKCE) | Your existing backup provider; same plain files on every device |
| Domain logic   | Pure TS in `src/domain/`, no RN imports  | Unit-tested with Jest, independent of the UI |
| Rest timer     | `expo-keep-awake`, `Vibration`, `expo-audio`, `expo-notifications` | Screen stays on, phone buzzes and dings; notification if the app is in the background |
| Graphs         | `react-native-svg` with a small line chart of our own | Few dependencies, enough for one line per exercise |
| Builds         | Expo Go during development, EAS for an APK later | No Android Studio needed |

Weights are stored in **grams as integers**, so 2.5 kg and 1.25 kg plates add up
exactly. The UI shows kg.

## Domain model

- **Exercise**: name, current weight (shared by every workout that uses it),
  free-text note (e.g. "pin 7, seat 3"), increment per success, equipment
  (barbell / dumbbell / machine / bodyweight), bar weight, default sets × reps,
  rest time.
- **Workout** (template): name, ordered list of exercises with sets × reps
  (and rest time, if different) for each. Workouts run in a rotation (A, B, A, …)
  so the app can say what comes next.
- **Session** (a performed workout): workout, start/finish time, one entry per
  exercise with the weight used and every set's state: `pending`, `done` or `failed`.
- **Progression**: when a session is finished, each exercise whose sets were all
  `done` gets its current weight raised by its increment. A failed set leaves it
  unchanged.
- **Deload**: when starting an exercise that hasn't been done for longer than a
  threshold (default 14 days), suggest a lower weight (default −10 % per extra
  2 weeks, rounded to what the plates allow). The suggestion can be accepted or
  ignored.
- **Volume**: Σ weight × reps over completed sets; shown per session, with a
  running total as the overall progress figure.

## Storage format

Two files in the app's document folder, mirrored to `Apps/Gym Logger/` in
OneDrive:

- `state.json`: `{ "format": 1, "settings": {…}, "exercises": […], "workouts": […] }`
- `sessions.jsonl`: one finished session per line. A deleted workout stays as
  a marker line (`deletedAt`, no exercises) so the deletion syncs; readers
  should skip lines with `deletedAt`.
- Local only, never synced: `active.json` (the workout in progress) and
  `device.json` (theme, keep screen on).
  Two copies merge by taking the union of session `id`s, so there is no
  conflict handling to speak of.

Weights are in grams in both files. A JSONL line is a `Session` from
`src/domain/types.ts`. Exercises, workouts and settings carry `updatedAt`, and
deletions leave a `deletedAt` tombstone, so two copies of `state.json` merge
item by item (newest change wins; `src/domain/sync.ts`).

Sync: on start and shortly after each change, download both files, merge with
the local copy, write the result locally and upload it if it changed (with
the file's eTag, so a concurrent upload from another device triggers a re-merge
instead of being overwritten). The local files stay the source of truth, so
the app works offline.

## Set interaction

Tap an untouched set → `done` with all reps (green); the rest timer starts.
Each further tap → `failed` with one rep fewer (red, showing the reps actually
done), down to 0. One more tap → back to untouched. Volume counts the reps
actually done, including those of failed sets.

## Milestones

Every milestone ends in something that runs on the phone.

- [x] **M0 Setup**: repo, Commitizen, Keep a Changelog, Expo scaffold, plan.
- [x] **M1 Domain core**: types, plate calculator, progression, volume and
      deload rules, all unit-tested.
- [x] **M2 Storage + exercises**: JSON/JSONL file store with a format
      version; list, create and edit exercises (name, weight, increment, note);
      kg/lb setting.
- [x] **M3 Workouts**: create a workout from exercises with sets × reps; reorder;
      set the rotation.
- [x] **M4 Live session**: start the next workout, check off sets
      (done/failed), finish → saved to the log, progression applied.
- [x] **M5 Rest timer**: starts on set completion, countdown, keep-awake,
      vibrate + ding at zero, notification if the app is in the background.
- [x] **M6 Log**: list of past sessions with the last one highlighted and the
      next one clear; total volume per session and overall.
- [x] **M7 Graph per exercise**: weight (and volume) over time.
- [x] **M7c Themes**: Light, Sand, Dark, Black, or follow the system;
      colours come from `useThemed(makeStyles)` in `src/ui/theme.ts` (never
      hard-code colours in components). Totals ≥ 10 t are shown in tonnes.
- [x] **M7b Progress screen**: volume per workout/week/month for Month,
      3 months, Year and All; every exercise with a trend line and change;
      the same ranges on exercise graphs (range buttons instead of zooming).
- [x] **M8 Plate visualisation**: draws the bar with the fewest plates that
      make the total, Eleiko colours, configurable plate inventory.
- [x] **M9 Deload prompt**: wire the deload rule into starting a session.
- [ ] **M10 OneDrive sync**: Microsoft sign-in (Files.ReadWrite.AppFolder,
      offline_access) in Settings; sync engine as described above. Testable on
      the web preview first; phones need a development build.
      - [x] Mergeable state (timestamps, tombstones, merge rules)
      - [x] App registration (user, in Entra admin center) → client id
      - [x] Sign-in + token storage, Graph client, sync engine, status in Settings
      - [ ] Verify on phones once there is a real build (M11)
- [ ] **M11 Real builds**: development/standalone build for Android (APK) and
      iPhone, so the app runs without Expo Go.
- [ ] **M12 Polish**: settings (plate inventory, deload rule, default rest),
      export button (zip of both files) as an extra.

## Conventions

- Conventional Commits, checked by a `commit-msg` hook (`cz check`).
- `CHANGELOG.md` follows Keep a Changelog and is generated by `cz bump`
  (feat → Added, fix → Fixed, refactor/perf → Changed).
- Before every commit: `npm run typecheck` and `npm test`.

## Decisions

- **Next workout**: the rotation suggests the next one; any workout can be
  started instead.
- **Dumbbells**: symmetric, one weight for both hands.
- **Units**: kg or lb as one app-wide setting. Storage stays in grams; lb
  mode shows lb and uses an lb plate set (45/35/25/10/5/2.5).

- **Storage**: local JSON + JSONL files are the source of truth, synced to an
  OneDrive app folder so iPhone, Android and the web preview share data.
  Expo Go is only a development tool; the app will run as a real build.

## Next steps

- **M11 Real builds** is next (moved up): the user's routine is phone locked
  in a pocket with music in headphones, which needs the real app.
  - Android: `eas build -p android --profile preview` → APK to install.
  - iPhone: deferred. Free Apple ID via Xcode first
    (`npx expo run:ios --device --configuration Release`, reinstall every
    7 days); the Apple Developer Program if it sticks.
  - Check on both phones: Microsoft sign-in (`gymlogger://auth`), the locked-
    phone chimes (`assets/rest-alarm.m4a`, background audio) and the
    notification fallback.
- Remaining: M12 polish (plate inventory and deload rule as settings,
  export), iPhone build when a cable is at hand, and whatever real use at
  the gym turns up.
- Second Android build: the rest ding plays once, with music lowered,
  whether the phone is locked or not (handover via the background track's
  position updates).
- Findings from the first Android build: sign-in works (redirect route
  added); locked + headphones played the chimes over the music, now handed
  over to a ducked ding while the track keeps the app alive. Silent mode
  without headphones only vibrates, as wanted.
- Findings from Expo Go testing: unlocked, the ding ducks music (was too
  short, now ~2.6 s); locked iPhone only buzzed (ringer off); locked
  Android did nothing until unlock. Keep-screen-on is now a setting, off by
  default.
- Checking UI: `npx expo export -p web` and screenshot it in a headless
  browser; the web preview stores data in localStorage (`files.web.ts`).
  Avoid `<Link asChild>` around a Pressable with a style array: it crashes
  on web. Use `router.push` in `onPress`.
- Tooling notes: `expo install` needs `EXPO_OFFLINE=1` where api.expo.dev is
  blocked; `npm run bundle` checks the Android bundle builds.

## Working on it

```sh
npm install          # also points git at .githooks (Conventional Commit check)
npm test             # domain unit tests
npm run typecheck
npx expo start       # scan the QR code with Expo Go on the phone
cz commit            # guided Conventional Commit (pip install commitizen)
cz bump              # new version + CHANGELOG.md section + git tag
```
