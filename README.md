# Nine Lives

> 아홉 개의 공부방, 아홉 도시의 네온 시계.

Nine cozy study rooms in nine cities, each with a live local clock — a quiet place to study, write, or just leave on in the background.

[![Live demo](https://img.shields.io/badge/Live-nine--lives--club.netlify.app-7fffd4?style=for-the-badge)](https://nine-lives-club.netlify.app)
[![Built with Grok](https://img.shields.io/badge/Built%20with-Grok-000000?style=for-the-badge)](https://grok.com)

**Live:** [https://nine-lives-club.netlify.app](https://nine-lives-club.netlify.app)

**Built with Grok.**

![Nine Lives desktop — nine study rooms with live city clocks](docs/screenshots/desktop-1280x800.png)

<p align="center">
  <img src="docs/screenshots/mobile-390x844.png" alt="Nine Lives on a phone, centered on the visitor’s room" width="280">
  &nbsp;
  <img src="docs/screenshots/desktop-christmas-lounge.png" alt="Christmas Lounge — a fireplace study room with a tree and falling snow" width="520">
</p>

## Features

- **Nine rooms, nine clocks.** A 3×3 grid of study rooms. Each outer room belongs to a character in a fixed city (New York, London, Paris, Seoul, Sydney, Singapore, São Paulo, Dubai) and shows that city’s local time, including DST. Neon styling is only for the clock glyphs and glow — it is not part of the name.
- **You are in the center.** The middle tile is always **YOU**. It uses the browser time zone for the clock, and looks up a visitor city (no geolocation prompt) so nearby characters can greet you.
- **The room follows the hour.** In each city’s local time the scene shifts: desk study (07:00–16:59), lamp-lit evening (17:00–21:59), lights out (22:00–23:59), and night (00:00–06:59), with short looping video where art exists and a 2.5s crossfade when the scene changes.
- **A shelf of themes.** Rainy Window, Moonlight Window (and a Boy cast), Christmas, Christmas Lounge, Snow, Fireplace, Winter Sunlight Window, Late Night Study Room, Library, Cafe, and Classroom. Pick one in Settings, or let the weekly auto schedule (America/New_York) advance it.
- **Christmas Lounge.** A single immersive fireplace room — tree, snow, and the full cast of 18 characters taking the space one per hour.
- **A second cast.** Late Night Study Room (and Moonlight · Boy) swap in a male cast in their own cities, with their own art.
- **Live weather.** Each tile shows a compact icon and temperature from [Open-Meteo](https://open-meteo.com/), in °F or °C. Rain and snow fall on the glass when the theme and weather call for it.
- **Quiet company.** Short speech bubbles in the character’s language of the room — silenced before 7 a.m. local time.
- **Music and ambience.** A 1-hour original chillhop soundtrack (loaded only when you press Music) plus rain or a CC0 fireplace loop, depending on the theme.
- **Eight UI languages.** English, Korean, Japanese, Simplified Chinese, Spanish, French, German, and Portuguese, from the URL, the browser, or an English switch in Settings.
- **Made for the home screen.** Add-to-Home-Screen icons and a web app manifest, plus a full-screen control where the browser allows it (with an iOS-friendly path).

## How it was built

Nine Lives was built with Grok. It is a static, single-page app: one `index.html` of HTML, CSS, and vanilla JavaScript, with stills and H.264 scene loops served as files under `assets/`. There is no framework and no bundler for the page itself.

`index.template.html` is the source. `build.py` writes `index.html` from that template (media stays as files, never inlined). The site is deployed to Netlify. A couple of Netlify Functions (`/api/hit`, `/stats`) keep an owner-only visitor counter in Netlify Blobs. Clocks use the `Intl` API and IANA time zones. Visitor city comes from `ipapi.co`, then `ipwho.is` as a fallback. Weather comes from the Open-Meteo forecast API. Ambience is a mix of HTML audio and the Web Audio API.

Room art is a set of illustrated stills and short breathing loops; some clips were cleaned up from generated video. The soundtrack and the © line on the page are SuperAlex’s.

## Run locally

This is a static site. You do not need `npm install` just to look at it.

```bash
git clone https://github.com/Hyun5/nine-lives.git
cd nine-lives
python3 -m http.server 8080
```

Then open [http://localhost:8080](http://localhost:8080). Opening `index.html` as a `file://` page will load the layout, but music, weather, and the city lookup expect to be served over HTTP.

To rebuild `index.html` from the template (optional; today this is a straight copy):

```bash
python3 build.py
```

`npm ci` is only required when deploying the Netlify Functions, so the visitor-stats bundle can include `@netlify/blobs`.

### Useful query flags (for previewing)

| Flag | What it does |
|---|---|
| `?theme=moonlight` | Open a specific theme (`rainy`, `christmaslounge`, `studyroom`, …) |
| `?hour=22` | Preview every room at that hour |
| `?city=Seoul` | Pretend the visitor is in that city |
| `?lang=ko` | Force a UI language |
| `?weather=off` | Skip live weather |
| `?order=fixed` | Keep the default city slot order |

## Project structure

```
index.template.html      Page source (UI + app logic)
index.html               Built page (this is what Netlify publishes)
build.py                 Copies the template to index.html
music.m4a                1-hour soundtrack (loaded on demand)
manifest.webmanifest     Add to Home Screen / standalone display
assets/rooms/            Base stills and loops (r01–r09 × desk/dark/off/bed)
assets/rooms_rainy/      Rainy Window art
assets/rooms_male/       Late Night Study Room cast
assets/rooms_moonlight_male/
assets/rooms_library/    Library, Cafe, Classroom sets
assets/rooms_cafe/
assets/rooms_classroom/
assets/christmas_lounge/ Christmas Lounge overlay
assets/winter/           Shared winter props and overlays
netlify/functions/       Visitor hit + owner stats
docs/screenshots/        README captures
```

## Rooms

The eight outer cells are filled east-to-west by each city’s current UTC offset, skipping the center YOU tile. Each city has a backup in a nearby zone (for example Seoul → Tokyo) when a swap is needed. Los Angeles / Aya is kept in the data and is not shown in the outer ring.

| Slot art | Character | City | Time zone |
|---|---|---|---|
| r01 | Mia | New York | `America/New_York` |
| r02 | Sora | London | `Europe/London` |
| r03 | Hana | Paris | `Europe/Paris` |
| r04 | Lani | Seoul | `Asia/Seoul` |
| r05 (center) | YOU | visitor city | browser time zone |
| r06 | Nao | Sydney | `Australia/Sydney` |
| r07 | Lin | Singapore | `Asia/Singapore` |
| r08 | Mio | São Paulo | `America/Sao_Paulo` |
| r09 | Coco | Dubai | `Asia/Dubai` |

Late Night Study Room uses its own cast: Julian (Boston), Callum (Edinburgh), Emre (Istanbul), Jiho (Busan), Kai (Seattle), Tane (Auckland), Arjun (Mumbai), Mateo (Mexico City), and Tobi (Lagos).

### Weekly theme schedule

Auto-switch times are in `America/New_York`. You can always override the pick in Settings.

| Starts | Theme |
|---|---|
| (default) | Rainy Window |
| 2026-11-22 10:00 | Moonlight Window |
| 2026-12-06 10:00 | Christmas |
| 2026-12-13 10:00 | Snow |
| 2026-12-20 10:00 | Fireplace |
| 2026-12-27 10:00 | Winter Sunlight Window |

## Credits

© 2026 SuperAlex. All rights reserved.

- Soundtrack and site: [SuperAlex on YouTube](https://www.youtube.com/@SuperAlex5)
- Weather data: [Open-Meteo](https://open-meteo.com/)
- Fireplace ambience: a CC0 loop (used in Lounge / Fireplace / Christmas)

Made by **Hyunsuk** — [X @Hyunsuk](https://x.com/Hyunsuk) · [GitHub @Hyun5](https://github.com/Hyun5)
