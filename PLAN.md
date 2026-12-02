# Tempo — Build Plan for Claude Code

> Drop this file (and `CLAUDE.md`) into an empty repo and tell Claude Code: **"Read PLAN.md and execute Phase 0, then Phase 1."**
> Product spec: `docs/PROPOSAL.md` (paste the original proposal there).

---

## 0. Key decision: web first, then native iOS

**Build the demo as an installable web app (PWA) hosted on GitHub Pages. Port to native iOS afterwards.**

Why:

| | Web PWA (now) | Native iOS (later) |
|---|---|---|
| Hosting on GitHub | ✅ GitHub Pages, free, auto-deploy | ❌ GitHub can't install iOS apps. Needs TestFlight / App Store |
| "Add to apps" | ✅ Safari → Share → Add to Home Screen. Opens full-screen with its own icon | Normal install |
| Requirements | Any computer, a browser | Mac + Xcode + $99/yr Apple Developer account + Apple's **Family Controls entitlement** approval for distribution |
| Real app blocking | ⚠️ Simulated with an iOS Shortcuts automation (see §4). Soft block that can be skipped | ✅ Real Screen Time shielding |
| Iteration speed | Very fast | Slow (entitlements, extensions, device testing) |

The demo shows the full product: intervention, breathing animation, flashcards, unlock, dashboard, social. The **Shortcuts bridge** makes it run the intended way on a real iPhone: open Instagram → Tempo appears → do cards → Instagram unlocks for N minutes. Native iOS then swaps the soft block for real `ManagedSettings` shielding and reuses the same design, data model and logic.

---

## 1. Stack (web)

- **Vite + React + TypeScript**
- **Motion** (`motion/react`, formerly Framer Motion) for every animation
- Plain CSS with CSS variables (design tokens) — no Tailwind, so the Apple Music look can be tuned precisely
- **vite-plugin-pwa** for manifest, icons and offline service worker
- **IndexedDB** via `idb-keyval` (with a `storage.ts` adapter so Supabase can replace it later)
- **Vitest** for the scheduling, scoring and unlock logic
- **GitHub Actions → GitHub Pages** deploy on push to `main`
- Later: `sql.js` + `jszip` for `.apkg` Anki import (runs in the browser, no server)

---

## 2. Repo layout

```
tempo/
  CLAUDE.md
  PLAN.md
  docs/PROPOSAL.md
  docs/SHORTCUTS_SETUP.md        # user-facing iPhone setup guide
  .github/workflows/deploy.yml
  public/icons/                  # 180/192/512 + maskable, apple-touch-icon
  src/
    design/tokens.css            # colors, type scale, radii, shadows, blur
    design/motion.ts             # shared springs/durations/easings
    design/components/           # Card, Button, ProgressRing, Sheet, GradientBackdrop
    core/                        # pure TS, no React — ports 1:1 to Swift later
      types.ts                   # Card, Deck, Review, Session, Settings, UnlockWindow
      srs.ts                     # SM-2-lite spaced repetition
      gate.ts                    # lock state machine: locked → in-session → unlocked(until) → locked
      score.ts                   # Tempo Score (consistency-weighted, anti-farm)
      storage.ts                 # adapter interface + IndexedDB implementation
      bridge.ts                  # Shortcuts URL builders + URL-param parsing
    features/
      onboarding/                # welcome, pick exam, pick apps, set rules, install guide
      intervention/              # breathing gradient → "earn your time"
      review/                    # flashcard session
      unlock/                    # completion + unlock animation + hand-off to Shortcut
      dashboard/                 # today ring, streak, history, time earned
      decks/                     # create/edit cards, seed MCAT deck, (later) .apkg import
      social/                    # leaderboards (mock data, clearly labeled)
      settings/
    app/App.tsx, router.tsx
  tests/
```

`core/` stays framework-free so it can be translated directly to Swift.

---

## 3. Phases & agent split

The rule: **one agent sets up the shared base alone, then parallel agents each work in separate folders, then one agent integrates.** Agents never edit the same files at the same time.

### Phase 0 — Foundation (main session, no subagents) · ~1 session
1. Scaffold Vite/React/TS, add Motion, vite-plugin-pwa, idb-keyval, Vitest.
2. Set `base: '/tempo/'` (repo name) in `vite.config.ts`. Use hash routing (`HashRouter`) so GitHub Pages never returns 404s on refresh.
3. Write `design/tokens.css` and `design/motion.ts` (see §5). **This must exist before any agent builds UI.**
4. Write `core/types.ts` and the `storage.ts` interface (signatures only).
5. Add `deploy.yml` (actions/configure-pages → build → upload-pages-artifact → deploy-pages). Push. Confirm the empty shell loads at `https://<user>.github.io/tempo/` and installs to the Home Screen.
6. Commit. This is the contract every agent builds against.

### Phase 1 — Parallel build (3 subagents, run together, each in its own git worktree)

| Agent | Owns (only edits) | Delivers |
|---|---|---|
| **A · Core logic** | `src/core/**`, `tests/**`, `features/decks/` | `srs.ts`, `gate.ts`, `score.ts`, IndexedDB storage, seed MCAT deck (~60 original cards, no copyrighted content), deck editor. Full unit tests for gate timing, streaks and anti-farming (re-reviewing the same card the same day earns nothing). |
| **B · Motion & core flow UI** | `src/design/components/**`, `features/intervention/`, `review/`, `unlock/` | Breathing gradient intervention, card flip/reveal, "Again / Hard / Good / Easy" grading, animated progress, unlock moment. Uses mock data through the `core/types.ts` interfaces. |
| **C · Shell & secondary screens** | `features/onboarding/`, `dashboard/`, `social/`, `settings/`, `docs/SHORTCUTS_SETUP.md` | Onboarding (incl. Add-to-Home-Screen and Shortcuts setup steps), dashboard, social tab with mock universities/friends labeled "Preview", settings (cards required, minutes earned, schedules). |

Each agent prompt should include: "Read CLAUDE.md, PLAN.md §5 and `src/design/`. Only edit your owned paths. Mock what you need from `core/types.ts`. Finish with `npm run build && npm test` passing."

### Phase 2 — Integration + bridge (main session) · ~1 session
1. Merge worktrees A → B → C.
2. Wire the real `core/` into the screens, replacing mocks.
3. Build `core/bridge.ts` and the URL entry points (§4).
4. Test the full loop on an iPhone (§6). Fix rough edges.
5. Deploy.

### Phase 3 — Polish & review (1 subagent + main)
- **Reviewer agent** (fresh context, read-only): checks against `docs/PROPOSAL.md` §3 (aesthetic) and §6 (MVP list). Reports gaps. Main session fixes them.
- Lighthouse PWA pass, reduced-motion support, dark mode as default.

### Phase 4 — Anki import (1 agent)
`.apkg` = zip containing SQLite. Unzip with `jszip`, read `notes`/`cards` with `sql.js`, strip HTML, map to `Card`. Also support CSV/TSV.

### Phase 5 — Native iOS (separate track, needs a Mac)
See §7.

**Deferred** (as the proposal says): subscriptions, AI cards, real social backend, analytics. Social stays mock until Supabase.

---

## 4. Making it work as intended on iPhone: the Shortcuts bridge

A web app cannot block other apps. iOS **Shortcuts → Automation → "App is opened"** can run an action whenever Instagram/TikTok/Reddit opens. one sec originally used this same approach. Here's how the loop works:

**Shortcut 1 — "Tempo Gate"** (run by the automation when a restricted app opens, set to *Run Immediately*):
1. Get file `Shortcuts/tempo_unlock_until.txt` (if missing → treat as 0).
2. If `Current Date` (Unix seconds) **<** file value → *Stop* (still unlocked, let them through).
3. Otherwise → *Open URL* `webapp://<user>.github.io/tempo/` (opens the installed Home Screen app). Fallback if that scheme doesn't work on the device: `https://<user>.github.io/tempo/#/intervene`.

**Shortcut 2 — "Tempo Unlock"** (called by the web app after the cards are done):
1. Receive text input (minutes).
2. Save `Current Date + minutes` as Unix seconds to `tempo_unlock_until.txt` (overwrite).
3. Optionally *Open App* → the app they were trying to reach.

**Web app side:**
- When the app is locked, it opens straight to the intervention screen. Don't rely on deep-link paths: `webapp://` launches are reported to ignore the path.
- After a session is completed: `location.href = 'shortcuts://run-shortcut?name=Tempo%20Unlock&input=text&text=' + minutes`.
- The app also records the unlock window internally so the dashboard shows "Unlocked · 14:32 left".

**Ship both Shortcuts as iCloud links** in `docs/SHORTCUTS_SETUP.md` and in onboarding. (Build them once by hand on your iPhone → Share → Copy iCloud Link.) Onboarding then just says: install Tempo to Home Screen → add 2 shortcuts → create 1 automation → pick apps.

**Phase 2 spike — verify first on a real iPhone, before polishing:**
- [ ] `webapp://` opens the installed PWA (iOS 16.4+). If not, use the `https://` fallback (opens Safari, which has **separate storage** from the Home Screen app). In that case put the review flow state in the URL/hash or accept that the Safari copy has its own deck progress.
- [ ] Automation runs without a confirmation prompt (needs "Run Immediately", iOS 17+).
- [ ] `shortcuts://run-shortcut` from a standalone PWA works and returns cleanly.

**Honest caveat to show in the demo:** this is a soft block. Users can delete the automation. Native iOS fixes that.

---

## 5. Design system (put in `tokens.css` / `motion.ts` in Phase 0)

Direction: **Apple Music, not a study app.** Calm, dark, typographic, with slow ambient gradients.

- **Type:** `-apple-system, "SF Pro Display", system-ui`. Scale: 34/28/22/17/15/13. Big bold titles (700, tight letter-spacing −0.02em), quiet secondary text at 60% opacity.
- **Color:** near-black base `#0B0B0F`, elevated surfaces `rgba(255,255,255,0.06)` with `backdrop-filter: blur(30px)`. Accents are gradient pairs (e.g. deep coral → magenta, indigo → violet) used sparingly. **No productivity greens, no confetti, no gamified badges.** One accent per screen.
- **Depth:** translucent cards, soft long shadows, 20–28px radii.
- **Motion** (`motion.ts`): `calm = { type:'spring', stiffness:120, damping:20 }`, `snappy = { stiffness:300, damping:30 }`; breathing cycle 4s in / 4s out; no bounce overshoot over ~3%. Respect `prefers-reduced-motion`.
- **Signature moments:**
  1. *Intervention:* full-screen gradient blob slowly expanding/contracting with "Breathe in… / out". After 1 cycle: "Earn your time — 10 cards to Instagram."
  2. *Review:* one card centered like album art; tap to flip (3D Y-rotation); a thin progress line at the top fills like a song scrubber.
  3. *Unlock:* the progress line resolves into a ring that closes, the gradient warms, "15 minutes earned." Like finishing an album. Understated.
  4. *Dashboard:* "Now Playing"-style hero card for today's goal; streak and history as clean rows.

---

## 6. Definition of done (demo)

On a real iPhone:
1. Visit the GitHub Pages URL → Add to Home Screen → Tempo icon, opens full-screen.
2. Onboarding sets 10 cards / 15 min, installs the 2 shortcuts + automation for Instagram.
3. Open Instagram → Tempo intervention appears with breathing animation.
4. Review 10 cards → unlock animation → back to Instagram, which now opens freely.
5. After 15 min, opening Instagram triggers Tempo again.
6. Dashboard shows cards done, streak, time earned; Social tab shows the preview leaderboard.
7. `npm test` green; Lighthouse PWA installable; works offline.

---

## 7. Native iOS track (Phase 5)

Needed: Mac with Xcode, paid Apple Developer account, a physical iPhone (Screen Time APIs don't work in the Simulator). The development Family Controls entitlement works for testing on your own device; **request the distribution entitlement from Apple early** because TestFlight/App Store need it and approval takes time.

Targets:
- **App** (SwiftUI + SwiftData): port `core/*.ts` → Swift 1:1; rebuild screens with the same tokens.
- **DeviceActivityMonitor extension:** re-applies shields when the unlock window ends.
- **ShieldConfiguration extension:** custom-styled shield screen (Tempo gradient + "Earn your time").
- **ShieldAction extension:** handles the shield button. iOS will not let it open your app directly, so it posts a notification the user taps to open Tempo. Don't promise automatic redirection (per the proposal).
- App Group shared between targets for unlock state.

Agent split for native: one agent ports `core/` + tests (XCTest), one builds the extensions, the main session builds SwiftUI screens. Distribute via TestFlight (link can be posted in the GitHub README).
