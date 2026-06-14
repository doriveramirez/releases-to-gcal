# Releases.com → Google Calendar

Browser extension (Chrome / Edge) that adds [releases.com](https://www.releases.com/) release dates to Google Calendar **with air times**, not as all-day events.

## Features

- Embedded buttons on product pages, calendar modals, and calendar list cards
- TV series: extra **Add all episodes** action (via the free [TVMaze API](https://www.tvmaze.com/api))
- Events always include a start time (TVMaze data or platform-based estimates for HBO, Netflix, cinemas, etc.)
- UI strings in English, Spanish, French, Portuguese, Chinese, and Russian (follows browser language)
- Scroll fix when closing calendar modals with uBlock Origin Lite enabled

## Screenshots

### Product page

Full-size buttons next to release dates on a product page (`/p/...`):

![Product page buttons](docs/screenshots/product-page-buttons.png)

### Calendar modal

Same buttons inside the quick-view overlay when you open a title from the calendar:

![Calendar modal buttons](docs/screenshots/calendar-modal-buttons.png)

### Calendar cards

Compact icons on calendar cards (📅 single release, 📺 all episodes for TV series):

![Calendar card buttons](docs/screenshots/calendar-cards-buttons.png)

## Installation

1. Clone or download this repository.
2. Open `chrome://extensions/` (or `edge://extensions/`).
3. Enable **Developer mode**.
4. Click **Load unpacked** and select the extension folder (the one containing `manifest.json`).
5. Visit [releases.com](https://www.releases.com/) — buttons appear automatically on supported pages.

To regenerate placeholder icons (optional):

```powershell
powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\scripts\generate-icons.ps1
```

## Usage

| Location | Buttons |
|----------|---------|
| Product page `/p/...` | Add to Google Calendar (+ all episodes for TV series) |
| Calendar modal | Same, next to release dates |
| Calendar card | Compact 📅 and 📺 icons next to the bell button |

- **One event** → opens a Google Calendar tab with the form prefilled.
- **Multiple events** → opens one tab per event (user gesture required to avoid popup blocking).

## How times are chosen

1. **Episodes:** TVmaze `airstamp` / `airtime` when available.
2. **TV series (date only):** typical show schedule from TVmaze.
3. **Everything else:** platform estimate (e.g. cinema 20:00, HBO 21:00, streaming midnight).

The event description notes the time source.

## Supported languages

`en`, `es`, `fr`, `pt`, `zh`, `ru` — based on `navigator.language`.

## Project layout

```text
manifest.json
background/     → TVMaze API (service worker)
content/        → injected UI, panel, scroll fix
lib/            → i18n, parser, time lookup, calendar URLs
popup/          → toolbar popup
icons/
docs/screenshots/
```

## Permissions

- `releases.com` — read release dates from the page you visit
- `api.tvmaze.com` — fetch episode schedules for TV series
- `storage` — optional local preferences

No account, API key, or personal data is collected or transmitted beyond these public endpoints.

## Limitations

- **All episodes** requires the show on TVmaze and a title containing `Season N`.
- Movies and games use estimated times (releases.com does not publish exact air times).
- Site HTML changes may require updates to `lib/parser.js`.

## License

MIT — see [LICENSE](LICENSE).

## Disclaimer

Not affiliated with releases.com, Google, or TVmaze. Use at your own risk.
