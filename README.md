# KAI & IGNIS — The Discipline Journey

A mobile-first, installable Progressive Web App (PWA) for the habit and time-blocked routine idea in the supplied notes and Google AI Mode conversation.

## What this first version does

- Create multiple routines called **Sessions**.
- Add daily goals to each session, with a category and exact start/end time.
- Display all goals with identical time windows together in one timeline block, while keeping each goal's name, session, completion state and streak separate.
- Mark a goal complete only inside its time window.
- Calculate an individual streak for every goal.
- Calculate a combined session streak: a day counts only when every goal active in that session for that date is completed on time.
- Reset the relevant goal streak after its window is missed; reset the session streak when any required goal in that session is missed.
- Support target lengths from 1 to 3,650 days. No streak freeze and no money penalties.
- Give one building piece for every on-time goal completion. A session target completed permanently adds a landmark to the world journey.
- Keep Kai and Ignis visible in different states (ready, active, urgent, missed, day secured). Neither character disappears when a streak resets.
- Offer browser notifications for block start, halfway point and ten minutes before the block ends **while the app is running**.
- Save goals, logs and rewards in browser local storage. Export/import a JSON backup.
- Cache the application shell for basic offline reopening after the first successful visit.

## Important limitations of the free web/PWA build

This is a **PWA**, not a native Android APK. Install it from Chrome on Android using **⋮ → Install app** (or **Add to Home screen**, depending on Chrome's wording). It opens in an app-like window.

A PWA icon is not an Android launcher widget. This version shows a widget-style Kai & Ignis card inside the app, but cannot place a live custom widget on the Android home screen.

Browser timers are not a dependable alarm scheduler after Android suspends or closes the PWA. The three alert stages are checked while the app is running. Guaranteed background alarms and a real Android home-screen widget require a native Android app (Kotlin/Flutter) with native scheduling/widget code, or a remote Web Push scheduler with a backend.

All data in this build is stored **only in this browser on this device**. There is no account, cloud sync or multi-device backup. Use Settings → Export backup regularly. Importing replaces the current local data.

Vercel Hobby is free for personal, non-commercial projects under its current terms. Do not use the Hobby plan for a commercial product; check current Vercel plan rules before monetising or publishing for customers.

## Run locally on Windows

1. Install Node.js LTS from https://nodejs.org/ if `node -v` does not work.
2. Extract this ZIP to a normal folder, for example `C:\Users\Lenovo\Projects\kai-ignis-pwa`.
3. Open CMD in that folder.
4. Run:

```bat
npm install
npm run dev
```

5. Open the local address shown by Vite (usually `http://localhost:5173`).

For the production build:

```bat
npm run build
```

## Deploy free to Vercel

1. Create a GitHub account/repository and upload the extracted project folder.
2. Sign in at https://vercel.com/ and choose **Add New → Project**.
3. Import the GitHub repository.
4. Vercel should detect Vite. Use these settings if it asks:
   - Framework preset: **Vite**
   - Build command: `npm run build`
   - Output directory: `dist`
   - Install command: `npm install`
5. Press **Deploy**. No database, API key or environment variable is required for this personal version.
6. Open the generated `https://....vercel.app` URL on Android Chrome.
7. Tap **⋮ → Install app** (or **Add to Home screen**) and confirm.

## How to use the app

1. Open **Today → Create your first session**.
2. Name the session, e.g. `Morning Session`, and choose `30 days`.
3. Add goals such as Brush, Prayer, Exercise and Breakfast. Each goal needs a start and end time.
4. Create a second session, e.g. `Study Session`, and add its goals. If goals in separate sessions have the same exact start/end times, they share one visible block and one alert schedule.
5. During the saved time window, tap **Complete**. The goal gets one permanent building piece.
6. A session day is secured only after every goal active in that session is completed on time.
7. Complete the session's target streak to add its permanent world landmark.
8. Use **Settings → Export backup** to save your data.

## Rules implemented

- A new goal has its own history and does not rewrite earlier goal records.
- Archiving a goal/session takes effect from tomorrow, preserving today's scheduled requirement and all older history.
- Goals that are added after their end time has passed today begin tomorrow.
- Overnight time windows are not supported in version 1.0. Set each goal's end time later than its start time on the same day.
- The session target is a consecutive-day target. A missed required goal resets that session's current streak to zero; it does not delete already-earned pieces or completed landmarks.
- The characters always remain present. Missed days change the mood, not the character's existence.

## Project structure

```text
kai-ignis-pwa/
  public/
    icons/
    manifest.webmanifest
    sw.js
  src/
    main.jsx
    styles.css
  index.html
  package.json
  vercel.json
```
