# Forge — Gym Tracker

A mobile-first personal gym tracker starter built with HTML, CSS, JavaScript, Supabase and GitHub Pages. Designed for iPhone as an installable PWA with dark/light themes.

## Features in this starter
- Workout logging: date, training split, exercises, sets, weight and reps
- Nutrition logging: calories, protein, carbs and fats
- Body measurements: weight, chest, waist, arms and thighs
- Dashboard, recent activity, weekly split and weight trend chart
- Local-first storage and CSV/JSON export
- Supabase email/password authentication and PostgreSQL cloud sync
- Row Level Security policies in `supabase/schema.sql`
- PWA manifest and basic service worker

## 1. Run locally
Use a local static server (not `file://`), for example:
```bash
python -m http.server 8000
```
Open `http://localhost:8000`.

Without Supabase configuration, this app runs in local-first mode. Data is saved in the current browser's localStorage and is not automatically backed up.

## 2. Create Supabase project
1. Create a project at https://supabase.com.
2. Open SQL Editor and run `supabase/schema.sql`.
3. In Project Settings → API, copy the Project URL and public anon/publishable key.
4. Open the app → Settings → Cloud connection and paste those values.
5. Save, then create an account or sign in.

**Never use a Supabase service-role key in frontend code.** The public anon/publishable key is designed for client use when RLS is correctly enabled.

## 3. Deploy with GitHub Pages
1. Create a GitHub repository named `gym-tracker`.
2. Upload all files and folders in this project to the repository root.
3. In repository Settings → Pages, select **Deploy from a branch**, choose `main` and `/ (root)`.
4. Wait for the Pages deployment and open the provided HTTPS URL.
5. On iPhone, open the URL in Safari → Share → Add to Home Screen.

## Important notes / current starter limitations
- This is a starter implementation, not a fully audited production app.
- Workout exercise details are stored as JSON in each session's `payload` field to keep the initial schema compact.
- Offline records are kept locally. This first version does not yet implement a durable offline-to-cloud retry queue or conflict resolution. Export a backup before clearing browser data or changing devices.
- Cloud sign-in uses Supabase email/password. If email confirmation is enabled, confirm your email before signing in.
- Add your own privacy policy before making the app public or collecting other users' data.
- The PWA shell can cache the app, but third-party Supabase and chart libraries still require network access unless separately bundled.

## Suggested next improvements
- Add edit/delete controls and cloud sync retry queue.
- Add exercise library and personal-record detection.
- Add charts for volume, workout frequency and nutrition targets.
- Add data import and profile settings.


## Cloud sync behaviour
- After sign-in, the app downloads the authenticated user's rows from all three Supabase tables and replaces the matching browser-local lists with those cloud rows.
- The Settings panel has a **Sync now** action and displays the number of records downloaded.
- New records show whether they reached Supabase or were only saved locally.
- Existing local-only records are not automatically uploaded during sign-in. Export a backup before changing sync behaviour; import/migration should be an explicit, reviewed step.
- Configure the Supabase URL and publishable key separately on each origin/device (for example, localhost and GitHub Pages each have separate browser storage).
