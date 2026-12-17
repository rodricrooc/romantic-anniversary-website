# Romantic Anniversary Website — Interactive Love Gift 💌

A customizable, single-page romantic website for surprising your girlfriend, boyfriend or partner on an anniversary, Valentine's Day, birthday or another special occasion. Turn your favorite memories into an interactive gift.

## Features
- Configurable countdown and romantic question to reveal the surprise.
- Editorial cherry-red, lilac and cream design with an illustrated glass heart, animated mascots and rotating message.
- Interactive photo album with page turns, keyboard and touch controls.
- Full-screen **12-slot asymmetric scrapbook** with Polaroids, a heart, rounded and oval frames. Scroll down to expand and back up to fold it.
- **Optional video memories** in slots 1, 3 and 12: muted, inline looping playback begins once the collage is expanded and visible. Videos pause when folded, off-screen, hidden or paused; photos remain as fallback.
- Interactive music discs with Spotify links and QR codes, WebGL with CSS fallback.
- Secret love letter in an interactive envelope, responsive layout and reduced-motion support.

## Quick start

Clone or download this repository. Open `frontend/index.html` or serve it locally:

```bash
git clone https://github.com/rodricrooc/romantic-anniversary-website.git
cd romantic-anniversary-website
npx serve frontend -l 8000
```

On Windows PowerShell, use `npx.cmd serve frontend -l 8000` if scripts are blocked. Open http://localhost:8000. The default demo unlocks after four seconds; answer **amor** or **love**. No build or backend is required.

## Make it yours

1. Edit `frontend/config.js` to configure the date (ISO 8601 with timezone offset), question, accepted answers and hint. Leave the date as `null` for demo mode. Use `?preview=1` on localhost to test a future date.
2. Add your own photographs to `frontend/assets/photos/` and update the album and 12 collage slots in `frontend/index.html`. Keep descriptive alt text.
3. Add short MP4 clips (H.264) to `frontend/assets/videos/` and set a slot's `data-video="assets/videos/your-clip.mp4"` and `data-video-label`. Retain an image as its poster. No clips are included.
4. Change the captions, details, rotating message and letter in `frontend/index.html`. Edit `songs` in `frontend/records.js` for Spotify track IDs.
5. Deploy your own copy to a static host with `frontend` as the publish directory.

See [Customization](docs/personalizacion.md), [Architecture](docs/arquitectura.md) and [Deployment](docs/despliegue.md).

## Privacy and credits
The countdown and question are visual interactions, not authentication. Never commit personal photos, videos or secrets to a public repository. Use a private copy and protected hosting for personal memories. This template contains only generic illustrations and example content, not the private project's media. Google Fonts are optional; local system fonts provide fallback. Third-party notices are in [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md). The MIT license applies to original contributions only; third-party assets and code remain subject to their own terms.

## Latest additions
- Hand-drawn 9×10 word search with a hidden romantic phrase, animated ink highlights, floating hearts and four hearts that fill as you find the words. A final celebration reveals the message. Supports pointer, touch and keyboard.
- Editorial lily love letter with cream paper, wine-pink layout, floral stamp and editable calligraphy. Its closing poster has staggered typography, a floating envelope, a heart burst on opening and a smooth letter reveal. Animations respect reduced-motion preferences.
- Official Spotify embed for the selected example track via **Escuchar aquí**. Playback depends on Spotify availability and account; no audio files are included.

The public template uses generic photos, original SVG illustrations and example tracks, rather than the private project's personal content or third-party reference image.
