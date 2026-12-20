<p align="center">
  <img src="assets/banner.png" alt="Real Heads & Tails banner" width="100%">
</p>

<p align="center">
  <img src="assets/logo.png" alt="Real Heads & Tails logo" width="120">
</p>

<h1 align="center">Real Heads &amp; Tails</h1>

<p align="center">
  <b>Swipe. Flip. Celebrate.</b><br>
  A coin toss app with a real 3D coin, your own coins, and a party after every toss.
</p>

<p align="center">
  <img alt="Platform" src="https://img.shields.io/badge/platform-Android-3ddc84?logo=android&logoColor=white">
  <img alt="Built with" src="https://img.shields.io/badge/built%20with-HTML%20%2B%20Capacitor-7b2ff7">
  <img alt="Offline" src="https://img.shields.io/badge/works-offline-ffd60a">
</p>

---

## Features

- **Real 3D coin.** A thick coin with a ridged rim, live lighting and shine that move as it spins.
- **Swipe to toss.** The coin flies up, spins and lands on a real random result.
- **Rich celebration.** Light rays, shock rings, a flash, a fanfare, and confetti cannons with streamers, stars and paper rain.
- **Your own coins.** Upload a front and a back from the gallery or take a photo. Crop with a circle, move it and zoom.
- **5 built-in coins** with matching background gradients, plus 5 themes.
- **Hold the coin** to switch coins or delete your own.
- **Works offline.** No account, no ads, no internet needed.

## Install on Android

1. Open the **Actions** tab of this repo and open the latest **Build Android APK** run.
2. Download **RealHeadsTails-apk** from *Artifacts* and unzip it.
3. Send `app-debug.apk` to your phone and tap it.
4. If asked, allow *Install unknown apps* for your file manager or browser.

> No run yet? Open **Actions → Build Android APK → Run workflow**. The build takes about 5 minutes.

## How to play

| Action | What happens |
|---|---|
| Swipe the coin | Toss it |
| Hold the coin | Pick or delete a coin |
| Top-left button | Add your own coin |
| Top-right button | Settings (themes and sound) |

### Add your own coin

1. Tap the upload button (top-left).
2. For **Front (Heads)** choose *Gallery* or *Camera*.
3. Drag the picture to move it and pinch or use the slider to zoom. The circle is the coin.
4. Do the same for **Back (Tails)**, give it a name and tap **Save coin**.

## Tap cheat (secret panel)

**Open it:** Settings → Themes → on the **Auto** button: tap, tap, then press and **hold the 3rd time for 3 seconds**.

At the top is the **Tap cheat** switch.

- **Off:** the coin is fair and real random. The swipe must start on the coin.
- **On:** the modes below unlock (they dim when it is off) and you can swipe anywhere.

Every mode row has a letter, a name, a **play button** (animated demo), an **i button** (how it works) and a switch. Tap the row name to open its options, where you choose what gives **Heads** and what gives **Tails**, then press **Preview** to watch a demo with your settings. Only one mode is active at a time, except **h**, which works together with any mode.

| Mode | How it works |
|---|---|
| **a** End of swipe, left / right | Swipe anywhere. The direction at the very end of the swipe decides |
| **b** End of swipe, up / down | Swipe ends going up or down |
| **c** Swipe shape | Vertical swipe = one result, horizontal swipe = the other |
| **d** Tap zones | First toss is random. After that, tap left/right (or top/bottom) half during or after the celebration, then swipe |
| **e** Tap or no tap | Tap after a toss and the next toss is your chosen result. Swipe straight away and it is the other |
| **f** Start of swipe | Like a, but where the swipe **starts** decides (left/right or top/bottom half) |
| **g** Phone tilt | After swiping, tilt a corner of the phone down for about a second. Each corner is Heads, Tails or Random. Has a Calibrate button and a live "Detected" readout |
| **h** Colour hint | During the celebration the screen splits into a light and a dark colour on opposite sides (black/white, red/green, blue/yellow, purple/brown). The side that stays **lit longer** shows the **next** result. Optional: tap a side to set the next toss |
| **i** Fingerprint sensor | Odd number of sensor taps = your chosen result. **Not active yet**, see below |

Also in the panel: *Vibrate on secret input*.

### Limits

- **Mode i** needs a small native Android service (accessibility / ADB permission) because web apps cannot read the fingerprint sensor. The counting logic is built in and waits for that service to call `window.rhtFingerTap()`.
- **Mode g** works only in portrait and on phones with motion sensors. Press *Calibrate* while holding the phone the way you normally do.
- The demos are animated previews drawn inside the app, not video files. They always follow your current settings.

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
www/modes.js            the cheat modes and their rules
www/core.js             3D coin, toss animation, sound, confetti
www/demo.js             animated demos for each mode
www/upload.js           coin picker, upload and crop
www/app.js              gestures, celebration, settings, secret panel
capacitor.config.json   Android wrapper settings
.github/workflows/      builds the APK on every push
```

## Credits

Coin art, sounds and confetti are all drawn and synthesized in code. No images or audio files are used.
