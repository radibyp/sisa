# Sisa

Sisa answers one question: **how much money can I safely spend today?**
Offline first. No account, no server, no bank connection.

## What is in v1

- **Hari Ini** — the safe-to-spend amount with its full breakdown, the monthly budget meter, the next three bills and the last five transactions.
- **Transaksi** — month switcher, search, filters, list grouped by day with daily totals, and a category statistics view with a comparison to last month.
- **Tagihan** — recurring monthly bills grouped into Terlambat, Minggu Ini, Nanti and Lunas. Mark paid with undo. Add, edit, pause and delete.
- **Dompet** — cash, bank, e-wallet and credit accounts. Credit detail shows the limit meter, statement date, due date and a pay action.
- **Pengaturan** — monthly budget, light/dark/system theme, bill reminders, categories, CSV export, JSON backup and restore, delete all data.
- **Onboarding** — three skippable steps: first account, monthly budget, reminders.

Money is stored as whole rupiah (integers). Dates are local `YYYY-MM-DD` keys.

## Run it

```bash
npm install
npx expo start          # then press a / i / w
npx expo start --web    # browser
```

Requires Node 20+. The app uses Expo SDK 58, Expo Router and React Native 0.88.

## Checks

```bash
npm run typecheck   # tsc --noEmit, strict
npm run lint        # expo lint
npm test            # jest: money, dates, finance rules, backup validation
```

The unit tests cover the rules that are easy to get wrong:

- day 29/30/31 due dates in short months and leap years,
- the safe-to-spend formula (budget − spent before today − unpaid bills this month or overdue, divided by days left, minus today),
- a paid bill creates one expense and drops the reservation, so nothing is counted twice,
- transfers are never income or expense,
- a card purchase is an expense on its date while a card payment is a transfer,
- backup files are validated before a restore is offered.

## Data and storage

- iOS and Android: `expo-sqlite` in `sisa.db`, with versioned migrations (`PRAGMA user_version`) and indexes on date, account and category. See `src/db/schema.ts`.
- Web: the same table shapes mirrored to `localStorage`, so the app also runs in a browser for design review. See `src/db/driver.web.ts`.
- The store (`src/store/useStore.ts`) writes through the repository, then reloads the snapshot, so an edit, a delete and a bill status change land in one transaction.

## Dev seed

No demo data ships in the app. To get a realistic dataset:

```bash
node scripts/seed.mjs          # writes sisa-dev-seed.json
```

Then open **Pengaturan → Pulihkan dari backup** and pick that file. The script uses the same backup format the app validates.

## Build with EAS

```bash
npx eas-cli@latest build --platform android --profile preview
npx eas-cli@latest build --platform ios --profile preview
npx eas-cli@latest submit --platform android
```

Add `eas.json` with your profiles and an `app.json`-style `extra.eas.projectId` from `eas init` before the first build. Bundle id: `app.sisa.finance`.

## Notes and deviations

- **Drizzle ORM is not used.** The SQLite driver is hand-written typed SQL over `expo-sqlite`. Drizzle's Expo driver is native only, and this app also runs in the browser preview through a second driver; one schema with two drivers was simpler and more transparent than two Drizzle dialects. Swapping the queries for Drizzle later only touches `src/db/driver.native.ts`.
- **`@expo/ui` is not used.** It is native only, and the date and day pickers here must also work in the browser build. Dates use a stepper instead.
- **Reanimated is not used.** Transitions use the React Native `Animated` API and the platform navigator animations, which keeps the worklets babel plugin out of the build.
- **Monthly reminders** use expo-notifications with a monthly trigger. Expo cannot express "the last day of every month", so the trigger day is capped at 28 while the bill itself is still clamped to the real month end.
- React Native Reusables with Uniwind was not added. The component set in `src/components` follows the same idea (small, typed, theme-aware components) without the Tailwind runtime.
