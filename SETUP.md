# RentingApps Admin - go live (APK + Supabase)

## A. Put these files in the repo `myapkstore/Myadmin`
In PowerShell (not CMD):
```powershell
cd C:\Users\Dexie
git clone https://github.com/myapkstore/Myadmin.git
cd Myadmin
Expand-Archive "C:\Users\Dexie\Downloads\myadmin-android-supabase.zip" -DestinationPath . -Force
git add -A
git commit -m "Add Android build and Supabase setup"
git push
```
The zip adds: `.github/workflows/android-apk.yml`, `supabase/setup.sql`, `supabase/seed_sample.sql`, `next.config.ts` (updated), `.gitignore`.

## B. Signing key (one time) - for the APK
Open `rentingapps-signing-PRIVATE.zip` and follow README-PRIVATE.txt: save two GitHub secrets
`ANDROID_KEYSTORE_BASE64` and `ANDROID_KEYSTORE_PASSWORD`
(repo > Settings > Secrets and variables > Actions). Never put these files in the repo.

## C. Build the APK
Actions > **Build Android APK** > Run workflow (it also runs on every push to `main`).
When it is green: Releases > newest build > download `RentingApps-Admin-vX.apk`.
Package id: `com.rentingapps.admin` (change it in `capacitor.config.ts` BEFORE the first install if you want another one).

## D. Supabase (one time)
1. supabase.com > New project (Singapore region). Use a strong database password and save it.
2. **Authentication > Sign In / Providers**: turn OFF "Allow new users to sign up" (only you will log in).
3. **Authentication > Users > Add user**: your email + password (tick "Auto Confirm User").
4. **SQL Editor > New query**: paste all of `supabase/setup.sql` > Run.
5. Optional: run `supabase/seed_sample.sql` for sample numbers (cleanup lines are at the bottom of that file).
6. **Project Settings > API**: copy the Project URL and the `anon public` key. Never use or share the `service_role` key.
7. Save them as GitHub secrets `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` (and in Vercel later).

## E. Important
- The screens are still the sample UI: the app does not read Supabase yet. Next step = login screen + replace the sample data with queries (`dashboard_summary`, `monthly_cashflow`, `income`, `expenses`...).
- This database is only for YOUR platform finances. Never store a store's orders, prices or customers here.
- Keep the signing key forever. A different key means every phone must uninstall first.
