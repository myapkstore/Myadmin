# Shareholder APK (read-only cash flow)

A second Android app, `com.rentingapps.shareholder`, built from the same repo. It contains ONLY the shareholder screens
(Cash Flow, My Share, Account). The owner pages are not packed into this APK.

## What a shareholder sees
Totals only: paid income, paid expenses, net cash flow, the profit-share pool and THEIR OWN share and payouts.
Not shown (and blocked on the server): store names, contacts, notes, individual transactions, other beneficiaries, settings.

## Files in this update
- `shareholder/app/*` - the shareholder screens (replace `app/` only inside the shareholder build)
- `components/shareholder-shell.tsx`, `capacitor.shareholder.config.ts`
- `.github/workflows/android-shareholder-apk.yml` - manual build (Actions > "Build Android APK (Shareholder)" > Run workflow)
- `supabase/shareholders.sql` - shareholder table + the 4 read-only functions
- UPDATED: `components/shell.tsx` (menu highlight fix for trailing slashes), `tsconfig.json` (owner build skips `shareholder/`), `supabase/setup.sql` (only the first user becomes owner)

## Steps
1. Push the files (same PowerShell steps as before).
2. Supabase SQL Editor: run `supabase/shareholders.sql` (after `setup.sql`). If you already ran the old `setup.sql`, this file also fixes the owner rule.
3. Add a shareholder: instructions are at the bottom of `shareholders.sql`.
4. Build: Actions > Build Android APK (Shareholder) > Run workflow. The APK appears in Releases as `RentingApps-Shareholder-vX.apk`
   (tag `shareholder-build-N`; it does not replace the owner app as "Latest").
5. Uses the same two signing secrets as the owner app. No new secrets.

## Not done yet
Login and live data. Both apps still show sample figures until the Supabase login + queries are added.
The shareholder build is manual-only for now so a failing first build of the owner app does not trigger two failures at once.
