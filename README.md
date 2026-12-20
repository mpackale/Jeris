# Jerissuvanto holiday app

A one-page mobile site for the Jerisjärvi trip (27.12.2026–6.1.2027), in Finnish and English.

- **Live in the browser:** clock, FMI weather at the cabin and at each ski resort.
- **Refreshed every 30 min by GitHub Actions** (`scripts/fetch_data.py` → `site/data/*.json`):
  - `sheet.json` – daily activity, lunch, dinner and cooks from the first tab of the Google Sheet
    (cooking duty is read from the cell colours, matched to the coloured pair names under *Ruoanlaittovuorot*)
  - `tracks.json` – Muonio ski track status (incl. Pallas, Olos, Jeris) from ladulle.fi
  - `resorts.json` – Pallas, Olos, Levi, Ylläs: fixed 2026–27 prices and hours + open slopes/lifts from skiresort.info
  - `events.json` – events from muonio.fi, levi.fi and yllas.fi
- Preview any day with `?date=2026-12-29` or the date picker at the bottom.

Prices and opening hours live in `RESORTS` in `scripts/fetch_data.py`.
