# Logo reveal video

24-second vertical (1080x1920) brand video for Reels and Stories: the logo builds and drives off, a truck drives up a sunset highway past the Arch, four selling points, the four services, then an end card.

- `anim.js` draws every frame: the logo animation, type and job-photo cards are code; the three highway shots are video clips underneath.
- `node render.mjs` writes `out/stl-logo-reveal.mp4` (needs Playwright with Chromium, and ffmpeg). `node render.mjs --stills 2,8,12` writes single frames.
- Tagline, slogan, phone, site address and the trust numbers are read from `config/business.json` at render time. Service names match `config/services.json`.

## What is real and what is AI

- **AI-generated:** the three highway clips (`clips/sources.json`). Made in OpenArt (Nano Banana 2.1 stills from the owner's truck photos, animated with Veo 3.1). The truck resembles ours but is not a photo of it. Owner approved AI footage for this brand video on 2026-12-03.
- **Real:** the logo and the four job photos (from `src/assets/jobs`).
- No music.

The clips are not stored in git. The render script downloads them from the links in `clips/sources.json`.
