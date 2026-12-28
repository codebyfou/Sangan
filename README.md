# Sangan

Lyrics that move with the room. For songwriters, rappers and singers.

1. Tap **Recognize room sound** and play music on any speaker.
2. Watch the frequency bars and input level. Sangan recognizes the rhythm and shows the BPM.
3. Paste your lyrics, then tap **Start session** (it unlocks once the rhythm is recognized).
4. Your lines move bar by bar with the music. Tap a line if you're off by one.

Everything runs on your device. Nothing is uploaded. Live at https://codebyfou.github.io/Sangan/

## Make a beat (not public yet)

`beat/` holds the beat maker: describe a style, hum a melody, tap or beatbox, and Sangan plays it back as a full beat. It then plays right inside a lyrics session or a freestyle, or goes to the Studio or an MP3. No AI service, no key: everything is composed and played on the device.

- `composer.js` turns words (English, German) or a hummed melody into a score, `engine.js` plays it, `hum.js` hears notes and hits, `maker.js` is the screen.
- `i/` holds the instrument samples from GeneralUser GS, see `i/LICENSE-GeneralUser-GS.txt`.
- It is hidden for everyone until you open the app once with `?lab`. `?lab=0` hides it again. To launch it, set `data-lab` on the `<html>` tag.

## Install as an app

Open the live link, then:
- **iPhone / iPad (Safari):** Share > Add to Home Screen, keep "Open as Web App" on, Add.
- **Android (Chrome):** menu > Add to Home screen > Install.
- **Mac (Safari):** File > Add to Dock.

It opens full screen with its own icon and starts offline after the first visit (`sw.js`). Songs saved in the browser don't carry over to the installed app on iPhone. Finding lyrics, beat links and the first stem split need a connection. Takes are not kept after the app closes, so save or share them first.
