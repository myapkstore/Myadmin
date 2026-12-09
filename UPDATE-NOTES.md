# DJM Services (admin) + ShareLedger (shareholder) update

## 1. Supabase (once)
SQL Editor -> run `supabase/crud.sql` (after setup.sql and shareholders.sql).

## 2. Repo
Unzip this over the repo, then remove the two leftover shareholder pages from the admin app:
    git rm -r app/account app/my-share
    git add -A && git commit -m "DJM admin + ShareLedger CRUD, icons" && git push origin main

## 3. Build
Actions -> "Build Android APK"               -> DJM Services admin (also runs on every push)
Actions -> "Build ShareLedger APK (Shareholder)" -> ShareLedger (manual: Run workflow)
APKs: Releases tab (and Artifacts of each run).

## 4. Add a shareholder
Supabase -> Authentication -> Users -> Add user (email + password, tick Auto Confirm).
Admin app -> Shareholders -> Add shareholder (same email, share %). They sign in to ShareLedger.
