<p align="center">
  <img src="assets/banner.png" alt="Real Heads & Tails banner" width="100%">
</p>

<p align="center">
  <img src="assets/logo.png" alt="Real Heads & Tails logo" width="120">
</p>

<h1 align="center">Real Heads &amp; Tails</h1>

<p align="center">
  <b>Swipe. Flip. Celebrate.</b><br>
  A coin toss app with a smooth, glitch-free coin, your own coins, and a party after every toss.
</p>

<p align="center">
  <img alt="Platform" src="https://img.shields.io/badge/platform-Android-3ddc84?logo=android&logoColor=white">
  <img alt="Built with" src="https://img.shields.io/badge/built%20with-HTML%20%2B%20Capacitor-7b2ff7">
  <img alt="Offline" src="https://img.shields.io/badge/works-offline-ffd60a">
</p>

---

## Features

- **Smooth coin.** Drawn on one canvas, so both faces and the rim show on every frame, including edge-on. Light on low-end phones.
- **Swipe to toss.** The coin flies up, spins and lands on a real random result.
- **Rich celebration.** Light rays, shock rings, a flash, a fanfare, and confetti cannons with streamers, stars and paper rain.
- **Your own coins.** Upload a front and a back from the gallery or take a photo. Crop with a circle, move it and zoom.
- **5 built-in coins**, 5 gradient themes and 15 named colours. Add your own named colours.
- **New theme for every toss** (Settings).
- **Portrait and landscape.** Reduced-motion friendly.
- **Hold the coin** to switch coins or delete your own.
- **Works offline.** No account, no ads, no internet needed.

## Install on Android

1. Open the **Actions** tab of this repo and open the latest **Build Android APK** run.
2. Download **RealHeadsTails-apk** from *Artifacts* and unzip it.
3. Send `RealHeadsTails.apk` to your phone and tap it.
4. If asked, allow *Install unknown apps* for your file manager or browser.

> Public repo warning: anyone logged in to GitHub can download the artifacts of a public repo. Keep the repo private if you do not want the APK public.

### Updating without losing the app (signing)

Android only installs an update over an app when **the package name is the same, the versionCode is higher and the signing key is the same**.

- Package name: always `com.realheadstails.app`.
- versionCode: set from the workflow run number, so it goes up on every build.
- Signing key: the old debug builds used a **new random key on every run**. That is why they could not update each other. Android has no way around this, it is a security rule.

**One-time setup** (the files are not in this repo, never commit them):

1. Create a release keystore once (or use the one that came with the project notes):
   `keytool -genkeypair -keystore rht-release.jks -alias rht -keyalg RSA -keysize 2048 -validity 10000`
2. In the repo open **Settings → Secrets and variables → Actions** and add 4 secrets:
   `RHT_KEYSTORE_BASE64` (the keystore, base64 on one line), `RHT_STORE_PASSWORD`, `RHT_KEY_ALIAS`, `RHT_KEY_PASSWORD`.
3. Run the workflow. The log prints the certificate fingerprint. It must be the same on every run.
4. **First time only:** uninstall the old debug-signed app (its key differs), then install the new APK. Coins you added and settings are stored inside the app, so they are lost on that one uninstall. Every build after that installs as a normal update and keeps your data.

Without the secrets the workflow still builds a debug APK, but that one can not update a previous install.

Keep the keystore file backed up. If it is lost you can never publish an update to the same install.

## How to play

| Action | What happens |
|---|---|
| Swipe the coin | Toss it |
| Hold the coin | Pick or delete a coin |
| Top-left button | Add your own coin |
| Top-right button | Settings |

### Settings

- **Themes:** Auto, 5 gradients and 15 colours, each with its name under it.
- **Add a colour:** a name and a colour picker. A name or an identical colour that already exists is refused.
- **New theme for every toss.**
- **Choose coin**, **Sound**, **Request a Feature** (Instagram link), **Help**.
- The developer line is at the bottom.

## Tap cheat (secret panel)

**Open it:** Settings → Themes → on the **Auto** button: tap, tap, then press and **hold the 3rd time for 3 seconds**.

At the top is the master **Tap cheat** switch. Off: the coin is fair and the swipe must start on the coin. On: you can swipe anywhere and the rules below apply.

Rules are in two shelves. Each row has an **i** (how it works), a **play button** (animated preview with your settings) and an independent switch. Several rules can be on together. The **Rule priority** list at the bottom decides which one wins: the first switched-on rule that applies decides. Rules that always apply (for example End Trail) end the search, and the panel marks the rules below them as never reached.

### Control the Next One

| Rule | How it works |
|---|---|
| **End Trail** | The direction at the very end of the swipe, left or right |
| **Start Trail** | The first 40 px of the swipe is extended as a line and its angle from the vertical centre line is measured. Under 10 degrees: random. Otherwise left lean or right lean decides |
| **End direction** | Swipe ends going up or down |
| **Swipe shape** | Vertical swipe or sideways swipe |
| **Tap zones** | After the first toss, tap a zone, then swipe |
| **Tap or no tap** | Tap after a toss, or swipe straight away |
| **Start zone** | Which half the swipe starts in |
| **Direction Box** | Source: start, end or either. A square (side = shorter screen side) or the phone-shaped rectangle is cut by its diagonals into top, right, bottom, left. Top and bottom give your result, left and right the opposite. A swipe within about 3 degrees of a diagonal is random |
| **V / inverted V** | A small V (or inverted V) at the start or the end. Tolerance from strict to loose |
| **Hold-time control** | Time from touch-down to the swipe starting to move. ms (multiples of 10, min 100) or seconds (0.1 to 1000). At or below the limit is within. Separate results for within and after. Turns off hold-to-pick-coin while on |
| **Stroke / Line control** | Result per stroke pattern (up, down, down then up, up then down) and up to 4 reference lines with reached / not reached results and a tolerance |
| **Per-action rules** | A result (Off / Random / Heads / Tails) for each swipe shape |
| **Preselected sequence** | Up to 20 results used one per toss, with progress and reset. When it runs out the normal rules return |
| **Accelerometer** and **Fingerprint** | **Coming soon.** Locked off, they do nothing. They have an info button and a labelled concept preview |

Every rule with a swipe shape has a **try pad**: draw a swipe and it shows the measurements and the result.

### See the Next One

| Rule | How it works |
|---|---|
| **Change colour for every toss** | Compares the name of the current colour with the next one. Ascending = Heads, descending = Tails. Pick the colours, their order, the letter position (1st, 2nd, 3rd, last), and alphabet-only or light-versus-dark. Ties go to the next letters, then random. Turns on *New theme for every toss* |
| **Celebration lights** | Four soft corner lights and five small orbiting lights. Your chosen bulb pulses 6 times with equal length and gaps. Second pulse brighter than the first = Heads, dimmer = Tails. Turns off *New theme for every toss*. Can not run with the colour rule |

The lights can only show a result that is already known (sequence, tap rules). If a swipe rule sits above them in the priority list, that rule decides after the lights and the hint can be wrong, so the panel warns about it.

## Limits (honest list)

- The APK build and a real-phone update test could not be run where this was written. The web app, rules and animation were tested in a headless browser (swipes in portrait, landscape size, all rules). Please check the first install on your phone.
- The Instagram button asks Android to open the link. Android opens the Instagram app when it handles that link, otherwise the browser.
- Touch pressure and contact size (the thick-versus-thin strokes in the notes) are not used yet.
- Accelerometer and fingerprint modes are not implemented.

## Build it yourself

```
npm install
npx cap add android
npx cap sync android
cd android && ./gradlew assembleDebug
```

Everything runs from the `www` folder. Open `www/index.html` in a phone browser to try it without building.

## Project layout

```
assets/                 logo and banner
www/index.html          page
www/style.css           look and feel
www/gesture.js          pure gesture maths (angles, V, lines, hold parsing)
www/features.js         every rule, its options, priority and colour logic
www/core.js             state, themes, sound, confetti
www/coin.js             canvas coin and toss animation
www/lights.js           celebration lights and bulb pulses
www/diagrams.js         settings diagrams
www/ui.js               settings, help and the secret panel
www/demo.js             animated previews
www/upload.js           coin picker, upload and crop
www/app.js              gestures and toss flow
capacitor.config.json   Android wrapper settings
.github/workflows/      builds and signs the APK
```

## Credits

Coin art, sounds and confetti are all drawn and synthesized in code. No images or audio files are used.
