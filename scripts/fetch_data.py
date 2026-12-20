#!/usr/bin/env python3
"""Fetch the data the trip app shows and write it as JSON under site/data/.

Each source is fetched on its own: if one fails, the others are still written
and the failed one keeps an "error" field so the page can fall back to a link.
Run locally:  python scripts/fetch_data.py
"""
import datetime as dt
import io
import json
import os
import re
import sys
import traceback

import requests

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "site", "data")
SHEET_ID = os.environ.get("SHEET_ID", "16wVVjx_xpKOPwp5q5gPGCdIUEYu27n5vkAR3N6nc_I4")
UA = {"User-Agent": "jeris-app/1.0 (holiday info page)"}
TZ = dt.timezone(dt.timedelta(hours=2))  # Finland in winter (EET)


def now_iso():
    return dt.datetime.now(TZ).isoformat(timespec="minutes")


def write(name, payload):
    os.makedirs(OUT, exist_ok=True)
    payload.setdefault("updated", now_iso())
    with open(os.path.join(OUT, name), "w", encoding="utf-8") as f:
        json.dump(payload, f, ensure_ascii=False, indent=1)
    summary = {k: (v if not isinstance(v, list) else f"{len(v)} items") for k, v in payload.items()
               if k in ("error", "legend", "start", "end", "errors", "days", "tracks", "events", "resorts")}
    print(f"wrote {name}: {json.dumps(summary, ensure_ascii=False)[:600]}")
    if name == "sheet.json" and "days" in payload:
        for d, f in zip(payload["days"], payload.get("debugFills", [])):
            print("  ", d["date"], "lunch:", d["lunchCook"], f["lunchFill"], "| dinner:", d["dinnerCook"], f["dinnerFill"], "| row cooks:", d["cooks"])


def guarded(name, fn):
    try:
        write(name, fn())
    except Exception as e:  # keep going with the other sources
        traceback.print_exc()
        write(name, {"error": f"{type(e).__name__}: {e}"})


# ---------------------------------------------------------------- sheet ----

def _txt(v):
    if v is None:
        return ""
    return re.sub(r"\s+", " ", str(v)).strip()


def _fill(cell):
    """Return the cell's solid fill as 'RRGGBB', or None for no/white fill."""
    f = cell.fill
    if f is None or f.fill_type != "solid":
        return None
    c = f.fgColor
    rgb = c.rgb if c is not None and c.type == "rgb" else None
    if not isinstance(rgb, str):
        return None
    rgb = rgb[-6:].upper()
    return None if rgb in ("FFFFFF", "000000") else rgb


def fetch_sheet():
    import openpyxl

    url = f"https://docs.google.com/spreadsheets/d/{SHEET_ID}/export?format=xlsx"
    r = requests.get(url, headers=UA, timeout=60)
    r.raise_for_status()
    wb = openpyxl.load_workbook(io.BytesIO(r.content), data_only=True)
    ws = wb.worksheets[0]  # first tab only
    rows = list(ws.iter_rows())
    label = lambda row: _txt(row[0].value).lower()

    # Header row: the one whose column B holds the start date "Su (27.12.2026)".
    hdr_i, start = None, None
    for i, row in enumerate(rows):
        m = re.search(r"(\d{1,2})\.(\d{1,2})\.(\d{4})", _txt(row[1].value) if len(row) > 1 else "")
        if m:
            hdr_i, start = i, dt.date(int(m[3]), int(m[2]), int(m[1]))
            break
    if hdr_i is None:
        raise ValueError("start date not found in column B")
    day_cols = [c for c in range(1, len(rows[hdr_i])) if _txt(rows[hdr_i][c].value)]

    def find(name, after=0):
        for i in range(after, len(rows)):
            if label(rows[i]).startswith(name):
                return i
        return None

    i_lunch, i_dinner = find("lounas"), find("päivällinen")
    i_special = find("spesiaali")
    i_count = find("muonavahvuus")
    i_act, i_cook, i_shop = find("aktiviteetit"), find("ruoanlaittovuorot"), find("kauppalista")

    # Cooking pairs: the named rows under "Ruoanlaittovuorot", with their colour.
    legend = []
    if i_cook is not None:
        for row in rows[i_cook + 1:(i_shop or len(rows))]:
            name = _txt(row[0].value)
            if name:
                legend.append({"name": name, "color": _fill(row[0])})
    by_color = {p["color"]: p["name"] for p in legend if p["color"]}

    def cook_for(cell):
        return by_color.get(_fill(cell)) if cell is not None else None

    def cell(i, c):
        if i is None or c >= len(rows[i]):
            return None
        return rows[i][c]

    days, debug = [], []
    for n, c in enumerate(day_cols):
        date = start + dt.timedelta(days=n)
        acts = []
        if i_act is not None:
            for i in range(i_act, (i_cook or i_act + 4)):
                t = _txt(cell(i, c).value) if cell(i, c) is not None else ""
                if t:
                    acts.append(t)
        # A coloured cell in a pair's own row also marks that pair's duty day.
        row_cooks = []
        if i_cook is not None:
            for i in range(i_cook + 1, (i_shop or len(rows))):
                if _txt(rows[i][0].value) and cell(i, c) is not None and (_fill(cell(i, c)) or _txt(cell(i, c).value)):
                    row_cooks.append(_txt(rows[i][0].value))
        lc, dc = cook_for(cell(i_lunch, c)), cook_for(cell(i_dinner, c))
        days.append({
            "date": date.isoformat(),
            "lunch": _txt(cell(i_lunch, c).value) if cell(i_lunch, c) else "",
            "dinner": _txt(cell(i_dinner, c).value) if cell(i_dinner, c) else "",
            "special": _txt(cell(i_special, c).value) if cell(i_special, c) else "",
            "activities": acts,
            "headcount": _txt(cell(i_count, c).value) if cell(i_count, c) else "",
            "lunchCook": lc,
            "dinnerCook": dc,
            "cooks": row_cooks,
        })
        debug.append({"date": date.isoformat(),
                      "lunchFill": _fill(cell(i_lunch, c)) if cell(i_lunch, c) else None,
                      "dinnerFill": _fill(cell(i_dinner, c)) if cell(i_dinner, c) else None})
    return {"start": start.isoformat(), "end": days[-1]["date"], "days": days,
            "legend": legend, "debugFills": debug}


# --------------------------------------------------------------- tracks ----

LADULLE_CITY = "muonio"


def fetch_tracks():
    url = f"https://api.ladulle.fi/v2/city/{LADULLE_CITY}?type=ski_trail"
    r = requests.get(url, headers=UA, timeout=30)
    r.raise_for_status()
    out = []
    for t in r.json():
        title = _txt(t.get("title"))
        low = title.lower()
        area = ("Pallas" if "pallas" in low else "Olos" if "olos" in low or "oloks" in low
                else "Jeris" if "jeris" in low or "särkijärvi" in low else "Muonio")
        out.append({
            "title": title,
            "area": area,
            "status": t.get("status"),
            "statusText": t.get("status_text"),
            "notice": t.get("notice"),
            "date": t.get("date"),
        })
    out.sort(key=lambda t: t["date"] or "", reverse=True)      # newest first ...
    out.sort(key=lambda t: -(t["status"] or 0))                # ... within best status
    res = {"source": f"https://ladulle.fi/fi/{LADULLE_CITY}", "tracks": out}
    for key, fn in (("levi", _tracks_levi), ("yllas", _tracks_yllas)):
        try:
            res[key] = fn()
        except Exception as e:
            traceback.print_exc()
            res[key] = {"error": str(e)}
    return res


LEVI_STATUS = {50: "Kunnostettu", 49: "Osittain kunnostettu", 11: "Ei kunnostettu"}


def _tracks_levi():
    """Levi routes on ladulle.fi come as groups of segments ("parts")."""
    r = requests.get("https://api.ladulle.fi/v2/city/levi?type=ski_trail", headers=UA, timeout=30)
    r.raise_for_status()
    routes = []
    for g in r.json():
        parts = g.get("parts") or []
        title = next((_txt(p.get("title")) for p in parts if p.get("title")), "") or _txt(g.get("title"))
        if not title:
            continue
        st = g.get("status") or 0
        groomed = sum(1 for p in parts if (p.get("status") or 0) >= 50)
        routes.append({"title": title, "status": st,
                       "statusText": g.get("status_text") or LEVI_STATUS.get(st) or ("Kunnostettu" if st >= 50 else "Ei tietoa"),
                       "date": g.get("date") or None, "partsGroomed": groomed, "parts": len(parts)})
    routes.sort(key=lambda x: x["date"] or "", reverse=True)
    routes.sort(key=lambda x: -x["status"])
    return {"source": "https://ladulle.fi/fi/levi", "routes": routes}


def _tracks_yllas():
    """Ylläs publishes only a km summary of open trails on its weather page."""
    r = requests.get("https://yllas.fi/en/weather/", headers=UA, timeout=30)
    r.raise_for_status()
    t = _page_text(r.text)
    m = re.search(r"Cross-country Skiing\s+(\d+)\s*/\s*(\d+)\s*km", t)
    out = {"source": "https://yllas.fi/en/weather/#trails", "map": "https://map.yllas.fi/"}
    if m:
        out["openKm"], out["totalKm"] = int(m[1]), int(m[2])
    cam = re.search(r"https://yllas\.fi/wp-content/uploads/weather-camera-photos/yllas-latukamera-[\w-]*?-768x432\.jpg", r.text)
    if cam:
        out["camera"] = cam[0]
    return out


# -------------------------------------------------------------- resorts ----
# Prices and hours are fixed for the season, copied from each resort's own
# 2026-27 price list and opening-hours page (links in "sources"). Live open
# slope km and lifts come from skiresort.info, which covers all four resorts.
RESORTS = [
    {
        "id": "pallas", "name": "Pallas", "lat": 68.0465, "lon": 24.0605,
        "skiresort": "pallas",
        "hours": {"fi": "Rinteet suljettu reissun aikana – kausi alkaa 20.2.2027 (10–17).",
                  "en": "Slopes closed during the trip – season starts 20 Feb 2027 (10–17)."},
        "closedUntil": "2027-02-20",
        "prices": {"adult": 50, "child": 38, "student": None},
        "childNote": {"fi": "lapsi 6–11 v. ja yli 65 v.", "en": "child 6–11 and 65+"},
        "buy": "https://www.laplandhotels.com/en/ski-resorts/pallas-ski-resort",
        "sources": ["https://a.storyblok.com/f/279002/x/5ff651cf0c/ski-resort-olos-and-pallas_price-list-2026-2027.pdf",
                    "https://www.laplandhotels.com/en/ski-resorts/pallas-ski-resort"],
    },
    {
        "id": "olos", "name": "Olos", "lat": 67.9126, "lon": 23.9285,
        "skiresort": "olos",
        "hours": {"fi": "19.12.–6.1. joka päivä 11–17. 7.–28.1. suljettu.",
                  "en": "19 Dec – 6 Jan daily 11–17. Closed 7–28 Jan."},
        "prices": {"adult": 50, "child": 38, "student": None},
        "childNote": {"fi": "lapsi 6–11 v. ja yli 65 v.", "en": "child 6–11 and 65+"},
        "buy": "https://www.laplandhotels.com/EN/ski-resorts/ski-resort-olos",
        "sources": ["https://a.storyblok.com/f/279002/x/5ff651cf0c/ski-resort-olos-and-pallas_price-list-2026-2027.pdf",
                    "https://www.laplandhotels.com/EN/ski-resorts/ski-resort-olos"],
    },
    {
        "id": "levi", "name": "Levi", "lat": 67.8040, "lon": 24.8090,
        "skiresort": "levi",
        "hours": {"fi": "Joulu–loppiainen pääosin 9.30–19, Express-gondoli 9.30–23. Tarkat ajat PDF:ssä.",
                  "en": "Christmas–Epiphany mostly 9:30–19, Express gondola 9:30–23. Exact hours in the PDF."},
        "hoursLink": "https://www.levi.ski/hubfs/Aukioloajat_joulu-uusi_vuosi_2026-2027.pdf",
        "prices": {"adult": 60, "child": 37, "student": None, "online": {"adult": 58.8, "child": 36.3}},
        "childNote": {"fi": "lapsi 6–11 v. ja yli 65 v.", "en": "child 6–11 and 65+"},
        "buy": "https://levi.skiperformance.com/en/store",
        "today": "https://www.levi.fi/en/ski/ski-resort-today",
        "sources": ["https://levi.fi/en/ski/levi-ski-resort-services/skipasses"],
    },
    {
        "id": "yllas", "name": "Ylläs", "lat": 67.5900, "lon": 24.1900,
        "skiresort": "yllaes",
        "hours": {"fi": "12.12.–6.1. joka päivä 10–19. Jouluaatto 10–15, uudenvuodenaatto 10–24.",
                  "en": "12 Dec – 6 Jan daily 10–19. Christmas Eve 10–15, New Year's Eve 10–24."},
        "prices": {"adult": 60, "child": 38, "student": None},
        "childNote": {"fi": "lapsi 6–11 v. ja eläkeläiset/yli 65 v.", "en": "child 6–11, pensioners/65+"},
        "buy": "https://yllas.skiperformance.com/en/products/skipass/634",
        "sources": ["https://ski.yllas.fi/en/lift-tickets/yllas-lift-ticket-price-list/",
                    "https://ski.yllas.fi/en/slopes-and-lifts/opening-hours/"],
    },
]


def _page_text(html_text):
    import html as _html
    t = re.sub(r"<script.*?</script>|<style.*?</style>", " ", html_text, flags=re.S)
    t = re.sub(r"<[^>]+>", " ", t)
    return re.sub(r"\s+", " ", _html.unescape(t))


def _skiresort_live(slug):
    url = f"https://www.skiresort.info/ski-resort/{slug}/snow-report/"
    r = requests.get(url, headers={"User-Agent": "Mozilla/5.0 (jeris-app)"}, timeout=30)
    r.raise_for_status()
    t = _page_text(r.text)
    live = {"source": url}
    m = re.search(r"([\d.]+) of ([\d.]+) km of slopes", t)
    if m:
        live["slopesKmOpen"], live["slopesKmTotal"] = float(m[1]), float(m[2])
    m = re.search(r"(\d+) of (\d+) (?:ski )?lifts", t)
    if m:
        live["liftsOpen"], live["liftsTotal"] = int(m[1]), int(m[2])
    m = re.search(r"Updated on: (\d{1,2} \w{3} \d{4})", t)
    if m:
        live["reportDate"] = m[1]
    return live


def _levi_today():
    r = requests.get("https://www.levi.fi/en/ski/ski-resort-today", headers=UA, timeout=30)
    r.raise_for_status()
    t = _page_text(r.text)
    m = re.search(r"Today at Levi!(.*?)(?:You can track the ski buses|See our Christmas|OPEN XC)", t)
    return m[1].strip()[:600] if m else None


def fetch_resorts():
    out = []
    for cfg in RESORTS:
        res = dict(cfg)
        try:
            res["live"] = _skiresort_live(cfg["skiresort"])
        except Exception as e:
            res["live"] = {"error": str(e)}
        if cfg["id"] == "levi":
            try:
                res["todayText"] = _levi_today()
            except Exception:
                pass
        out.append(res)
    return {"resorts": out}


# --------------------------------------------------------------- events ----
FI_MONTHS = {m: i + 1 for i, m in enumerate(
    "tammikuuta helmikuuta maaliskuuta huhtikuuta toukokuuta kesäkuuta heinäkuuta "
    "elokuuta syyskuuta lokakuuta marraskuuta joulukuuta".split())}


def parse_range(s):
    """'24.12.2026', '26.-28.12.2026', '20.11.2026 - 6.1.2027', '2.-3.4.2027'."""
    s = s.replace("–", "-").replace(" ", "")
    m = re.match(r"(\d{1,2})\.(\d{1,2})\.(\d{4})-(\d{1,2})\.(\d{1,2})\.(\d{4})", s)
    if m:
        return dt.date(int(m[3]), int(m[2]), int(m[1])), dt.date(int(m[6]), int(m[5]), int(m[4]))
    m = re.match(r"(\d{1,2})\.(\d{1,2})?\.?-(\d{1,2})\.(\d{1,2})\.(\d{4})", s)
    if m:
        y, m2 = int(m[5]), int(m[4])
        m1 = int(m[2]) if m[2] else m2
        y1 = y - 1 if m1 > m2 else y
        return dt.date(y1, m1, int(m[1])), dt.date(y, m2, int(m[3]))
    m = re.match(r"(\d{1,2})\.(\d{1,2})\.(\d{4})", s)
    if m:
        d = dt.date(int(m[3]), int(m[2]), int(m[1]))
        return d, d
    return None


def _events_levi():
    from bs4 import BeautifulSoup
    base = "https://www.levi.fi"
    r = requests.get(base + "/en/events/", headers=UA, timeout=30)
    r.raise_for_status()
    soup = BeautifulSoup(r.text, "html.parser")
    out, seen = [], set()
    for h2 in soup.find_all("h2"):
        title = _txt(h2.get_text())
        cal = h2.find_next("figure", attrs={"type": "calendar"})
        link = h2.find_next("a", href=re.compile(r"^/en/events/[^/]+"))
        if not title or cal is None or link is None:
            continue
        when = _txt(cal.find_next("span").get_text())
        rng = parse_range(when)
        key = (title, when)
        if not rng or key in seen:
            continue
        seen.add(key)
        out.append({"place": "Levi", "title": title, "start": rng[0].isoformat(), "end": rng[1].isoformat(),
                    "when": when, "url": base + link["href"]})
    return out


def _events_yllas():
    from bs4 import BeautifulSoup
    r = requests.get("https://yllas.fi/tapahtumat/", headers=UA, timeout=30)
    r.raise_for_status()
    soup = BeautifulSoup(r.text, "html.parser")
    out = []
    for card in soup.select("div[data-id]"):
        a = card.find("a", href=re.compile(r"yllas\.fi/tapahtumat/"))
        if a is None:
            continue
        parts = [_txt(x) for x in card.stripped_strings if _txt(x) not in ("", ",")]
        title = _txt(a.get_text()) or (parts[0] if parts else "")
        when = next((p for p in parts if re.match(r"\d{1,2}\.\d{1,2}?\.?", p) and parse_range(p)), None)
        if not title or not when:
            continue
        rng = parse_range(when)
        place = parts[-1] if parts and parts[-1] not in (title, when) else "Ylläs"
        out.append({"place": f"Ylläs · {place}", "title": title, "start": rng[0].isoformat(),
                    "end": rng[1].isoformat(), "when": when, "url": a["href"]})
    return out


def _events_muonio():
    from bs4 import BeautifulSoup
    r = requests.get("https://www.muonio.fi/tapahtumat.html", headers=UA, timeout=30)
    r.raise_for_status()
    soup = BeautifulSoup(r.text, "html.parser")
    out, seen = [], set()
    for src in soup.select(".js-events-source"):
        h = src.find(["h2", "h3"])
        m = re.match(r"(\d{1,2})\.\s*(\w+)\s+(\d{4})", _txt(h.get_text()) if h else "")
        if not m or m[2].lower() not in FI_MONTHS:
            continue
        d = dt.date(int(m[3]), FI_MONTHS[m[2].lower()], int(m[1]))
        for li in src.find_all("li"):
            a = li.find("a")
            if a is None:
                continue
            time = _txt(li.find("span").get_text()) if li.find("span") else ""
            key = (a.get("href"), d)
            if key in seen:
                continue
            seen.add(key)
            out.append({"place": "Muonio", "title": _txt(a.get_text()), "start": d.isoformat(),
                        "end": d.isoformat(), "when": f"{d.day}.{d.month}.{d.year} {time}".strip(),
                        "time": time, "url": a.get("href")})
    return out


def fetch_events():
    events, errors = [], {}
    for name, fn in (("Muonio", _events_muonio), ("Levi", _events_levi), ("Ylläs", _events_yllas)):
        try:
            events += fn()
        except Exception as e:
            traceback.print_exc()
            errors[name] = str(e)
    today = dt.datetime.now(TZ).date().isoformat()
    events = [e for e in events if e["end"] >= today]
    events.sort(key=lambda e: (e["start"], e.get("time", ""), e["place"]))
    return {"events": events, "errors": errors,
            "sources": {"Muonio": "https://www.muonio.fi/tapahtumat.html",
                        "Levi": "https://www.levi.fi/en/events/",
                        "Ylläs": "https://yllas.fi/tapahtumat/"}}


SOURCES = {
    "sheet.json": fetch_sheet,
    "tracks.json": fetch_tracks,
    "resorts.json": fetch_resorts,
    "events.json": fetch_events,
}

if __name__ == "__main__":
    only = set(sys.argv[1:])
    for name, fn in SOURCES.items():
        if not only or name in only:
            guarded(name, fn)
