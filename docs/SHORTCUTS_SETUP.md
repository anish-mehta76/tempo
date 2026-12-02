# Set up Tempo on your iPhone

Tempo is a web app. It can't block other apps by itself, so it relies on the iOS **Shortcuts** app: when you open Instagram (or any app you pick), an automation checks whether you've earned time. If you haven't, it opens Tempo. Finish your cards and Tempo records how many minutes you earned. Until those minutes run out, the app opens normally.

You'll set up:

1. Tempo on your Home Screen
2. Two shortcuts: **Tempo Gate** and **Tempo Unlock**
3. One automation: **App is opened → Tempo Gate**

It takes about five minutes. You need **iOS 17 or later** so the automation can run without asking each time.

> In the steps below, `<user>` is the GitHub username in your Tempo address. If you open Tempo at `https://alex.github.io/tempo/`, then `<user>` is `alex`.

---

## 1. Add Tempo to your Home Screen

1. Open `https://<user>.github.io/tempo/` in **Safari**.
2. Tap **Share** (the square with an arrow pointing up).
3. Scroll down and tap **Add to Home Screen**, then **Add**.
4. Open Tempo from the new icon. It runs full-screen, like any app.

Always use the Home Screen icon from now on. The Home Screen app keeps its own decks and progress, separate from Safari.

---

## 2. Install the two shortcuts

### Quick install (iCloud links)

| Shortcut | Link |
|---|---|
| Tempo Gate | **TODO: iCloud link for "Tempo Gate"** |
| Tempo Unlock | **TODO: iCloud link for "Tempo Unlock"** |

Tap a link, then **Add Shortcut**. If you install from the links, open **Tempo Gate** after adding it and check that its *Open URL* action points to your own Tempo address (see step 6 below).

> Maintainers: build both shortcuts once by hand following the steps below, then in Shortcuts long-press each one → **Share** → **Copy iCloud Link**, and paste the links into this table and into `src/features/onboarding/setup.ts` (`TEMPO_GATE_SHORTCUT_URL`, `TEMPO_UNLOCK_SHORTCUT_URL`).

If the links aren't available yet, build them yourself. Both are short.

### Shortcut 1: Tempo Gate

This runs every time a restricted app opens. If you still have earned time, it does nothing. Otherwise it opens Tempo.

Tempo keeps the end of your unlocked time in one file, `Shortcuts/tempo_unlock_until.txt` in iCloud Drive. It holds a single number: the moment your time runs out, in **Unix seconds** (seconds since 1 January 1970).

1. Open **Shortcuts** → **+** → name it **Tempo Gate**.
2. Add **Get File**.
   - Turn off **Show Document Picker**.
   - File path: `tempo_unlock_until.txt` (it lives in the Shortcuts folder).
   - Turn off **Error If Not Found**. If the file doesn't exist yet, you'll be treated as locked.
3. Add **Get Numbers from Input**, with the file as input. Then add **Set Variable** → name it `Until`.
   - If there's no number (first run, empty file), the comparison in step 5 treats it as 0, which means "locked".
4. Work out the current time in Unix seconds:
   1. Add **Date** and type `1 January 1970 00:00 UTC`.
   2. Add **Get Time Between Dates**: from that date to **Current Date**, in **Seconds**.
   3. Add **Set Variable** → name it `Now`.
5. Add **If** → `Now` **is less than** `Until`:
   - Inside the If, add **Stop This Shortcut**. You still have time, so the app opens normally.
6. After **End If** (the Otherwise branch, or simply below the If), add **Open URL**:

   ```
   webapp://<user>.github.io/tempo/
   ```

   This opens the installed Home Screen app (iOS 16.4+). Tempo opens straight to the breathing screen when you're locked, so no path is needed.

   **Fallback:** if `webapp://` doesn't open Tempo on your iPhone, use this instead:

   ```
   https://<user>.github.io/tempo/#/intervene
   ```

   This opens Tempo in Safari. Safari has separate storage from the Home Screen app, so your decks and progress there are tracked separately.

### Shortcut 2: Tempo Unlock

Tempo runs this after you finish a session. It receives the minutes you earned and saves when your time ends.

1. **+** → name it exactly **Tempo Unlock** (Tempo calls it by name).
2. Open the shortcut's details (ⓘ) and turn on **Receive input**, limited to **Text**. If there's no input, choose **Continue**.
3. Add **Get Numbers from Input**, with **Shortcut Input** as input. That's the minutes.
4. Add **Calculate**: that number × `60` → seconds earned. **Set Variable** → `Seconds`.
5. Work out `Now` exactly as in Tempo Gate, step 4.
6. Add **Calculate**: `Now` + `Seconds`.
7. Add **Save File**, with the result as input:
   - Turn off **Ask Where to Save**.
   - Destination path: `tempo_unlock_until.txt` in the Shortcuts folder.
   - Turn on **Overwrite If File Exists**.
8. Optional: add **Open App** and choose the app you usually head to, such as Instagram. Then Tempo hands you straight back.

Tempo starts it with:

```
shortcuts://run-shortcut?name=Tempo%20Unlock&input=text&text=<minutes>
```

Turn on **Settings → iPhone setup → Use Shortcuts** in Tempo so it does this after each session.

---

## 3. Create the automation

1. In Shortcuts, open the **Automation** tab → **+** (or **New Automation**).
2. Choose **App**.
3. Tap **Choose** and select the apps you restricted in Tempo (Instagram, TikTok, …).
4. Select **Is Opened** only.
5. Select **Run Immediately** and turn off **Notify When Run**. This is the iOS 17 option that skips the confirmation prompt.
6. Tap **Next** → **New Blank Automation** → add **Run Shortcut** → choose **Tempo Gate**.
7. Tap **Done**.

Try it: open Instagram. Tempo should appear with the breathing screen. Finish your cards, and Instagram opens freely until your minutes run out.

---

## Troubleshooting

**Instagram opens and nothing happens.**
Check that the automation is on, includes that app, and is set to **Run Immediately**. Open Tempo Gate manually: if it opens Tempo, the shortcut works and the issue is the automation.

**I get a "Run Tempo Gate?" prompt every time.**
The automation isn't set to Run Immediately, or the iPhone is on iOS 16 or earlier. Update to iOS 17+ and edit the automation.

**Tempo Gate opens Safari instead of the Home Screen app.**
Your device isn't handling `webapp://`. Make sure Tempo is added to the Home Screen and the address in Open URL matches exactly (including the trailing `/tempo/`). If it still opens Safari, use the `https://…/#/intervene` fallback and keep in mind Safari stores progress separately.

**I finished my cards but the app keeps sending me back to Tempo.**
- Confirm **Use Shortcuts** is on in Tempo's Settings.
- Check that the second shortcut is named exactly **Tempo Unlock**.
- Run Tempo Unlock manually with input `1`, then look in **Files → iCloud Drive → Shortcuts** for `tempo_unlock_until.txt`. It should contain one large number.
- Both shortcuts must compute `Now` the same way (step 4 of Tempo Gate). If one uses local time and the other UTC, the times won't line up.

**"Allow Tempo Unlock to access tempo_unlock_until.txt?"**
Tap **Always Allow** the first time. iOS asks once per shortcut.

**I want a break from Tempo.**
Turn off the automation in Shortcuts → Automation. Nothing else changes, and you can turn it back on anytime.

---

## An honest note

This is a soft block. The automation can be turned off or deleted at any time, and iOS sometimes delays it by a moment, so the restricted app may flash on screen before Tempo appears. Tempo is meant as a short pause before scrolling, not a lock you can't open. The native iPhone app will use Apple's Screen Time APIs for real app shielding.
