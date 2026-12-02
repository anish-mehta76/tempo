# Setting up Tempo on iPhone

Tempo is a website, so it can't watch other apps by itself. One shortcut and one automation do that job.

## 1. Add the shortcut

In Tempo (Safari), go to **Settings → Set up on iPhone → Add the Tempo shortcut**, or open
`https://anish-mehta76.github.io/tempo/shortcuts/Tempo.shortcut` on the iPhone. Tap **Add Shortcut**.

## 2. Make the automation

1. Shortcuts → **Automation** → **+**.
2. **App** → pick the apps you restricted → leave **Is Opened** on.
3. **Run Immediately** → pick **Tempo**.

Open one of those apps. Tempo should appear. Tempo marks Shortcuts as connected the first time the automation opens it.

## How it works

The `Tempo` shortcut has two modes:

- **No input** (run by the automation): if `Shortcuts/tempo_unlock_until.txt` in iCloud Drive holds a time later than now, it stops and the app opens normally. Otherwise it opens `…/tempo/#/intervene?via=shortcut`.
- **A number** (run by Tempo after a session, via `shortcuts://x-callback-url/run-shortcut?name=Tempo&input=text&text=15&x-success=instagram://`): saves now + that many minutes to the file, then reopens the app.

The shortcut opens Tempo in Safari. A Home Screen copy of Tempo keeps separate data on iOS, so use Tempo in Safari.

It's a nudge, not a lock: anyone can turn the automation off. The native iPhone app (Phase 5) will use Screen Time for a real block.

## Rebuilding the shortcut

On a Mac: `node scripts/build-shortcut.mjs`. It writes and signs `public/shortcuts/Tempo.shortcut`.
