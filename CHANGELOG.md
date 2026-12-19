# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).
Entries are generated from [Conventional Commits](https://www.conventionalcommits.org/)
by [Commitizen](https://commitizen-tools.github.io/commitizen/) (`cz bump`).

## [0.1.0] - 2026-12-19


### Added

- **session**: make the exercise tiles more compact
- **session**: type the day's weight by tapping it
- **settings**: make Sand the default theme for new devices
- **app**: draw the app icon in the Sand theme's colours
- **app**: add a dumbbell app icon
- **session**: add Discard next to Continue on the home screen
- **log**: open a logged workout to see it in full and delete it
- **log**: support deleting logged workouts across devices
- **settings**: keep theme and screen-on per device
- **settings**: add a Monokai theme and show themes as swatch chips
- **settings**: add colour themes: Light, Sand, Dark, Black or System
- **progress**: show totals of 10 t and more in tonnes
- **progress**: add a Progress screen with ranges, and ranges on exercise graphs
- **progress**: add range-based volume bars and per-exercise progress
- **deload**: offer lower weights when starting after a long break
- **deload**: suggest lower weights after a long break
- **plates**: show the plates to load on each barbell exercise
- **plates**: add a pound plate set and tolerate gram rounding
- **exercises**: show a progress graph on each exercise
- **log**: add per-exercise history for graphs
- **log**: add a workout log with total and weekly volume
- **log**: add helpers for the workout log and overall progress
- **rest**: play the rest-over chimes while the phone is locked
- **settings**: make keeping the screen on during workouts optional
- **rest**: show a rest countdown and alarm when it runs out
- **rest**: add rest timer state to the workout in progress
- **session**: record missed reps by tapping a failed set down
- **session**: add the workout screen with set check-off and finishing
- **session**: keep the workout in progress on the device
- **session**: add session start, set tapping and progression on finish
- **workouts**: add workout editor and a home screen with the rotation
- **workouts**: add save, delete and reorder actions for workouts
- **sync**: sync with OneDrive automatically and show status in Settings
- **sync**: add Microsoft sign-in and a OneDrive app-folder remote
- **sync**: add a sync engine that merges local files with a remote copy
- **sync**: make app state mergeable across devices
- **web**: support a web preview with localStorage-backed storage
- **settings**: add app-wide kg/lb unit setting
- **exercises**: add exercise list and create/edit screen
- **storage**: persist app state to files through a store provider
- **storage**: add versioned state.json and sessions.jsonl format
- **domain**: add kg/lb conversion, formatting and input parsing
- **domain**: add deload suggestion and workout rotation
- **domain**: add core types, set progression and volume rules
- **domain**: add plate calculator with Eleiko colours
- **domain**: add gram-based weight helpers

### Fixed

- **app**: add expo-system-ui so the System theme follows Android's dark mode
- **session**: give the plate info its own row in exercise tiles
- **rest**: fill the rest bar's progress to the full width
- **progress**: add the Progress row to the home screen
- **rest**: ding once, with lowered music, when the phone is locked
- **rest**: lower the music for the ding also when the phone is locked
- **sync**: add a route for the sign-in redirect
- **rest**: longer rest-over sound and no late ding after unlocking
- **ui**: make delete confirmations work in the web preview
- **exercises**: make the keyboard dismissable and Save always reachable
- **ui**: draw our own screen header instead of the native one
- **deps**: pin react-dom to 19.3.0 to match react
