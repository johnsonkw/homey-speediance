# Homey — Speediance

A [Homey](https://homey.app) app that connects to your **Speediance Gym Monster** account, tracks your
workout history, charts activity in Homey Insights, and fires a Flow trigger when a workout finishes.

> ⚠️ **Unofficial.** Speediance has no public API. This app talks to the same private mobile API the
> Speediance app uses, reverse-engineered from the (now discontinued) community project
> [UnofficialSpeedianceWorkoutManager](https://github.com/hbui3/UnofficialSpeedianceWorkoutManager).
> Speediance has been tightening API security, so endpoints, auth, or field names may change and
> break this app without notice. Use with your own account only.

## Features

- **Login** with your Speediance email + password during pairing.
- **Capabilities** (all logged to Homey Insights for charts):
  - Last workout: name, duration (min), calories (kcal), volume (kg)
  - This week: workout count, total volume (kg)
- **Flow trigger:** *A workout ended* — with tokens `name`, `duration`, `calories`, `volume`.
- Configurable **region** (Global / EU) and **poll interval** in device settings.

## How it works

The app polls `userTrainingDataRecord` on an interval (default 5 min). When a completed session newer
than the last one it has seen appears, it updates the capabilities and fires *A workout ended*. On first
run it sets a baseline so it does **not** fire for your existing workout history.

### About "workout started"

The API is polling-based and only exposes **completed** sessions — every record in
`userTrainingDataRecord` already carries an `endTime`/`endTimestamp`. There is no push/websocket and no
in-progress record, so a real-time *workout started* trigger is **not feasible** via this endpoint. It
would require a separate live-status/calendar endpoint that hasn't been found.

## Project layout

```
homey-speediance/
├── app.ts                        # App entry point
├── lib/speediance/               # API SDK (no Homey dependency)
│   ├── index.ts                  # Public barrel exports
│   ├── client.ts                 # SpeedianceClient (auth + endpoints)
│   ├── http.ts                   # HttpClient (headers, envelope, errors)
│   ├── normalize.ts              # Raw responses → WorkoutRecord / TrainingStats
│   ├── constants.ts              # Regions, endpoints, headers, codes
│   ├── errors.ts                 # SpeedianceError, SpeedianceUnauthorizedError
│   ├── types.ts                  # Shared interfaces
│   ├── util.ts                   # num / minutes / parseTimestamp helpers
│   └── debug.ts                  # Raw-response dump helper
├── drivers/account/
│   ├── driver.ts                 # Pairing (login_credentials → list_devices)
│   ├── device.ts                 # Lifecycle + poll orchestration (thin)
│   ├── driver.compose.json       # Driver manifest, pairing views, settings
│   └── lib/                      # Pure, testable device-side logic
│       ├── capabilities.ts       # Capability ids + record → values mapping
│       ├── workout-detection.ts  # Sort / new-workout detection / weekly rollup
│       ├── triggers.ts           # Flow trigger ids + token mapping
│       └── dates.ts              # Date-range formatting, start-of-week
└── .homeycompose/                # App manifest, capabilities, flow cards
```

The `lib/speediance/` SDK has no Homey imports, so it's reusable and unit-testable on
its own. The device pulls its pure logic into `drivers/account/lib/` and stays a thin
orchestrator (client wiring, the poll timer, and applying results).

## Develop

```bash
npm install
homey app validate            # or --level publish
homey app run                 # run on your Homey (requires `homey login`)
```

## Confirmed API details

Verified against a live account (Global region). The `userTrainingDataRecord` endpoint returns a
**direct array** of session objects with these fields (among others):

| Record field    | Meaning                        | Mapped to               |
|-----------------|--------------------------------|-------------------------|
| `id`            | Stable session id              | dedup / trigger firing  |
| `title`         | Workout name (e.g. "Free Lift")| `last_workout_name`     |
| `trainingTime`  | Active training **seconds**    | `last_workout_duration` (÷60) |
| `calorie`       | Calories (kcal)                | `last_workout_calories` |
| `totalCapacity` | Training volume (kg)           | `last_workout_volume`   |
| `totalEnergy`   | Energy (unit TBD)              | trigger token `energy`  |
| `endTimestamp`  | Completion time (epoch **sec**)| ordering / baseline     |
| `mileage`       | Distance (bike/rower; 0 for lifting) | captured, unused  |

The `userTrainingDataStat` endpoint returns `{ trainingTime, calorie, totalEnergy }` (no count/volume),
so weekly stats are computed from the records instead.

Required request headers (see `SpeedianceClient.ts`): `Versioncode: 40304`, `App_type: SOFTWARE`,
`Mobiledevices`, `User-Agent: Dart/3.9 (dart:io)`. The server derives the "appid" from these — missing
`App_type`/`Versioncode` yields error code `1002` ("Invalid appid"). Bump `Versioncode` if a future
build is enforced.

### Debugging

`SpeedianceClient` has a `debug` flag; set `client.debug = true` to log raw responses (top-level keys,
first-item keys, truncated JSON) for the data endpoints.

## Assets

Custom branding — a dumbbell mark on a teal gradient (brand color `#00C2A8`):

- `assets/icon.svg` + `drivers/account/assets/icon.svg` — the dumbbell glyph (black fill; Homey themes it).
- `assets/images/` — app store images (landscape, with "SPEEDIANCE" wordmark).
- `drivers/account/assets/images/` — driver images (square, glyph only).

Required sizes (all present):
```
App:    small 250×175, large 500×350, xlarge 1000×700
Driver: small 75×75,   large 500×500, xlarge 1000×1000
```

The PNGs are generated from the glyph geometry by `scripts/generate-assets.ps1` — edit the gradient
colors or `RECTS` there (and `icon.svg`) and re-run `powershell -File scripts/generate-assets.ps1` to
regenerate. The mark is an original design, not Speediance's trademarked logo.
