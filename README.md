# Real Heads & Tails

A coin-toss app for your phone. Swipe the coin to toss it, with lights, sound and falling paper on every toss.
Upload your own coin (front and back) from Gallery or Camera, crop it with a circle, and pick from 5 built-in coins.

## Run it
1. Create a GitHub repo and upload these 4 files: `index.html`, `manifest.webmanifest`, `sw.js`, `icon.svg`.
2. Repo Settings, Pages, Deploy from branch `main`, folder `/ (root)`.
3. Open the Pages link (https) on your phone, then "Add to Home Screen".

HTTPS is needed for the tilt sensor (mode e) on a real phone.

## Settings
- Themes: Auto (matches coin) + 5 gradients
- Fair game: OFF = real random (swipe must start on the coin). ON = rigged modes, swipe anywhere.

## Secret modes (Fair game ON)
| Mode | Switch with | Then |
|---|---|---|
| a | 2 fingers tap x1 | swipe ends curving left = Heads, right = Tails |
| b | 2 fingers tap x2 | horizontal swipe = Heads, vertical = Tails |
| c | 3 fingers tap x1 | tap left half = H, right half = T to build a queue; each toss uses the next one |
| d.1 | 3 fingers tap, then 1 finger tap | swipe left = Heads, right = Tails |
| d.2 | 3 fingers tap x2 | tap left/right half BEFORE swiping |
| e | 4 fingers tap x1 | after swiping, tilt ~1s: left down = Heads, right down = Tails (portrait only) |
| f | 4 fingers tap x2 | hint light on/off |
| g | 4 fingers tap, then 1 finger tap | taps before swiping: 0/even = Heads, odd = Tails |

The mode letter shows at the bottom for 1 second when you switch. Phone buzzes on each secret tap.
Hint light: top-left corner during celebration. Blue = Heads next, green = Tails next, grey = free. Tap it to change.

## Guesses I made from the notes (edit `evalSeq` map in index.html to change)
- d.2 gesture: your dot pattern was unclear, I used 3 fingers x2.
- Gesture patterns for d.1 and g ("+1") = multi-finger tap, then a 1-finger tap within 0.45s.
- Volume buttons (hint switching) and the fingerprint sensor cannot be read by a web app. I used tap on the hint light, and on-screen taps for mode g.
