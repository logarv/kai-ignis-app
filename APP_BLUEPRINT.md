# KAI & IGNIS — A-to-Z Product Blueprint

## 1. Product vision

KAI & IGNIS is a personal discipline journey: a time-blocked routine tracker with a persistent companion duo and a visual world that grows from real completed actions. It borrows the *energy and clarity* of gamified habit apps, but the core reward is the user's own growing home, village, city, country and continent—not a copy of another app's mascot, XP or coin economy.

The app is designed first for one person using Android, with a free Vercel-hosted PWA prototype and no paid AI API or database dependency.

## 2. Source-backed user requirements

The supplied MHTML includes two handwritten notebook photographs and a saved Google AI Mode conversation. The notes and conversation establish the following requirements:

- One app for tracking and implementing personal daily habits/goals, with a lively and encouraging feel.
- Goals belong to named sessions/routines such as Morning Session or Study Session.
- A user can create more than one session and run them simultaneously.
- Every goal has a specific daily start time and end time. The day should be organized as a sequence such as brush → prayer → exercise → work → breakfast, not as an unordered checklist.
- The timeline should highlight the current goal and move the companion to the next scheduled goal after completion.
- The user wants alerts at a goal's start, during its allotted window and shortly before its end, not just a reminder at night.
- The target should be selectable (examples discussed: 15 days, 30 days, custom dates and long durations) and progress should be visible as a `completed days / target days` counter.
- The user does not want a streak-freeze feature or a real-money deduction/penalty feature.
- The companion must not die or disappear after a missed day.
- The final companion idea is **Kai**, a small expressive traveler/builder, together with **Ignis**, a small living flame spirit that stays with him.
- Their moods and comments should change with the goal and time: waking/routine, exercise, reading/study, urgency, completion and a missed window.
- A completed goal should earn a small visible building material/piece.
- Completing all the goals in a session for its full target duration should unlock a larger, permanent visual reward. The journey discussed is Home/Village → City → Country → Continent.
- Multiple sessions may contain tasks scheduled for the same time. Those tasks should share one visible time block and one combined alert, without losing their separate identities or completion states.
- The user raised the question of an AI agent that reacts to achievements. The saved discussion recommended starting with smart rule-based reactions rather than a paid/complex AI agent.

## 3. Decisions used to reconcile overlapping streak requirements

The notes explored both goal-by-goal streaks and a combined daily/session streak. The implementation uses both, because that preserves old goal history while making the session reward meaningful:

### Goal streak

Each goal has its own consecutive-day streak. Completing Goal A does not increase Goal B's streak. Missing Goal A's time window resets Goal A's streak only. Adding a new goal never rewrites older goal records.

### Session streak

A session is a group of goals. A session day counts only when **all goals active in that session for that date** are completed inside their individual windows. Missing any required goal resets that session's combined streak to 0. This is the progress used for the session's target (for example, 12/30 days).

### Why both are useful

- The individual streak protects the user's history for each habit.
- The combined session streak makes the larger session reward depend on the whole routine, as requested.
- A newly added goal starts on its own active date; it does not retroactively erase previous days or another goal's personal streak.
- Archiving a goal starts tomorrow. It preserves today's requirement and all old history.

## 4. Reward design

### Daily micro-reward

Each on-time completed goal adds one permanent building piece to the user's reward collection. The home illustration grows through visual stages as pieces accumulate. These pieces are a record of actions, not spendable coins or points.

### Session macro-reward

A session adds a permanent landmark only after its combined streak reaches its target:

1. First completed session: Home / Village.
2. Second completed session: City.
3. Third and fourth completed sessions: Country expansion.
4. Fifth completed session: Continent.
5. Later completed sessions: expand the world further.

Already-earned pieces and landmarks are never removed when a later streak resets.

## 5. Kai & Ignis character states

- **Ready / upcoming:** Kai gets ready for the next task; Ignis glows softly.
- **Active:** Kai points attention toward the task; his line changes with the goal category.
- **Fitness:** an energetic/headband pose and motivating movement language.
- **Study / reading:** glasses and a focused line; Ignis acts like a tiny lamp.
- **Urgency:** sweat/alert expression and a brighter Ignis; the message mentions the time remaining.
- **Completed:** Kai celebrates and adds a building piece, then points to the next task.
- **Missed:** Kai looks disappointed briefly, but remains present and encourages a restart.
- **All today's goals complete:** Kai and Ignis celebrate a secured day.

Version 1 uses local rule-based messages, not a generative AI agent. This avoids needing a paid API key, internet access for every message or recurring AI costs. The rules can be expanded later.

## 6. Timeline and alert logic

- Goals are ordered by their start time.
- Goals with the exact same start and end times are shown inside one unified block, even if they belong to different sessions.
- The block shows each goal separately, with its session label, own completion button and own streak.
- The shared block uses one alert schedule: start, halfway and ten minutes before the end (duplicate alert times are collapsed for very short blocks).
- The app moves the character's focus to the active goal, otherwise the next upcoming goal.
- A goal can only be marked complete between its start and end time in this first version. Overnight windows are not supported.

## 7. Technical architecture in this release

| Layer | Implementation |
|---|---|
| Front end | React + Vite + responsive CSS |
| Delivery | Static Vite build on Vercel |
| Android use | Installable PWA from Chrome |
| Offline shell | Service worker caches the app shell and same-origin assets after first successful load |
| Storage | Browser localStorage on the device |
| Backup | JSON export/import |
| Character | Original inline SVG + CSS animation |
| Notifications | Browser notification permission + service-worker display, checked while app is running |
| Authentication | None in version 1 |
| Database | None in version 1 |
| AI | Rule-based coach, no external AI calls |

## 8. Important platform boundaries

This free web build is a PWA, not a compiled native Android APK:

- Android Chrome can install a web app to the home screen/launcher.
- The hero card is an in-app widget-style companion card. A PWA cannot create a real Android launcher widget.
- Browser JavaScript timers are not a guaranteed alarm engine when Android suspends or closes the app. This version checks alert moments while the PWA is running.
- Guaranteed alarms when the app is closed and a true Android home-screen widget need native Android code (Kotlin/Flutter) and Android scheduling/widget APIs, or a separate reliable remote-push backend.
- Data is local to the browser profile/device. Clearing site data may erase it. Export a JSON backup regularly.
- Vercel Hobby is intended for personal, non-commercial use under its current plan terms. A commercial/public launch may require a different plan and separate legal/product checks.

## 9. Suggested upgrade path after personal testing

1. Use this PWA for 30–60 days and confirm the time windows, combined session rule and reward loop feel right.
2. Add optional accounts/cloud sync (for example, Supabase or Firebase) only if multi-device backup is needed.
3. Build a native Android wrapper/app for exact background scheduling and a real home-screen widget.
4. Commission or generate a consistent original Kai & Ignis sprite pack for more detailed gestures (running, reading, pointing, celebrating, urgency and reset).
5. Consider an AI coach only after the rule-based messages have been tested and only if an API budget/privacy plan exists.
6. Consider public/commercial release only after validating the product with real users and checking current store fees, platform rules and hosting terms.

## 10. Explicitly excluded features

- No streak freeze.
- No real-money deduction, deposit, fine or anti-charity penalty.
- No coins, generic XP economy or daily pass system.
- Kai and Ignis do not die, vanish or get permanently destroyed after a missed day.
- No forced ads or subscriptions in this personal prototype.
