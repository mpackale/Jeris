/* Jerissuvanto holiday page. Plain JS, no build step.
 * Static data (sheet, tracks, resorts, events) comes from data/*.json, which a
 * GitHub Action refreshes every 30 minutes. Weather is fetched live from FMI.
 */
"use strict";

const CABIN = { lat: 67.9412821, lon: 24.0771347 };
const TZ = "Europe/Helsinki";
const FMI = "https://opendata.fmi.fi/wfs?service=WFS&version=2.0.0&request=getFeature";

const T = {
  fi: {
    weather: "Sää", today: "Tänään", tracks: "Ladut", resorts: "Laskettelukeskukset",
    events: "Tapahtumat", loading: "Ladataan…", testDate: "Testaa päivää", reset: "Nykyhetki",
    activity: "Ohjelma", lunch: "Lounas", dinner: "Päivällinen", special: "Herkku",
    people: "Paikalla", cooks: "Kokit", cookTbd: "kokit ei vielä merkitty",
    dayN: (n, m) => `Reissupäivä ${n}/${m}`,
    before: (d) => `Lomaan on vielä <span class="big">${d}</span> ${d === 1 ? "päivä" : "päivää"}`,
    beforeSub: (s) => `Reissu alkaa ${s}. Valitse alhaalta päivä, niin näet miltä sivu näyttää lomalla.`,
    after: "Reissu on ohi. Kiitos kaikille!",
    notTrip: "Ei vielä lomalla – päivän ohjelma näkyy tässä reissun aikana.",
    feels: "tuntuu kuin", wind: "tuuli", snow: "lumensyvyys", obsAt: "havainto",
    openOnly: "Auki olevat ladut", showAll: "Näytä kaikki ladut", map: "Latukartta",
    all: "Kaikki", noneOpen: "Yhtään latua ei ole merkitty auki.", groomed: "päivitetty",
    source: "Lähde", updated: "Tiedot päivitetty", weatherErr: "Säätietoja ei saatu juuri nyt.",
    dataErr: "Tietoja ei saatu juuri nyt.",
    hours: "Aukiolo", slopes: "Rinteitä auki", lifts: "Hissejä auki", dayPass: "Päivälippu",
    adult: "aikuinen", student: "opiskelija", noStudent: "ei opiskelijahintaa", online: "verkossa",
    buy: "Osta lippu", closedTrip: "Suljettu", noReport: "ei tuoretta rinneraporttia", report: "raportti",
    under6: "alle 6 v. ilmaiseksi", slopeSrc: "Avoimet rinteet: skiresort.info", resortToday: "Levi tänään",
    snowDepth: "Lumensyvyys", aurora: "Revontulet tänä yönä", auroraLv: ["heikko", "kohtalainen", "hyvä"],
    auroraWhy: (kp, cc) => `Kp-ennuste enint. ${kp} · pilvisyys ${cc} %`, auroraNote: "Paras aika noin klo 21–02, kun taivas on pimeä ja selkeä.",
    cams: "Kamerat", camNote: "Fintrafficin tiesääkamerat, päivittyvät noin 10 min välein. Napauta kuvaa suurentaaksesi.",
    leviTracks: (g, n) => `Levin ladut (${g}/${n} reittiä kunnostettu)`, yllasTracks: (o, n) => `Ylläksen ladut (${o}/${n} km auki)`,
    yllasNote: "Ylläs julkaisee vain avoinna olevien latujen määrän. Reittikohtainen tilanne kartalla.", openMap: "Avaa latukartta", parts: "osuutta kunnostettu",
    resortCams: "Rinnekamerat", moreCams: "Näytä muut kamerat", prevDay: "Edellinen päivä", nextDay: "Seuraava päivä",
    places: "Tekemistä lähialueella", placesNote: "Etäisyys linnuntietä mökiltä. Tarkista aukiolot ennen lähtöä (tiedot tarkistettu 20.12.2026).",
    evToday: "Tänään", evSoon: "Tulossa 7 päivän aikana", evLong: "Koko loman ajan", more: "Näytä lisää", noEvents: "Ei tapahtumia.",
  },
  en: {
    weather: "Weather", today: "Today", tracks: "Ski tracks", resorts: "Ski resorts",
    events: "Events", loading: "Loading…", testDate: "Test a date", reset: "Now",
    activity: "Plan", lunch: "Lunch", dinner: "Dinner", special: "Treat",
    people: "People", cooks: "Cooks", cookTbd: "cooks not marked yet",
    dayN: (n, m) => `Trip day ${n}/${m}`,
    before: (d) => `<span class="big">${d}</span> ${d === 1 ? "day" : "days"} to go`,
    beforeSub: (s) => `The trip starts on ${s}. Pick a date below to preview a holiday day.`,
    after: "The trip is over. Thanks, everyone!",
    notTrip: "Not on the holiday yet – the day's plan shows here during the trip.",
    feels: "feels like", wind: "wind", snow: "snow depth", obsAt: "observed",
    openOnly: "Open tracks", showAll: "Show all tracks", map: "Track map",
    all: "All", noneOpen: "No tracks are marked open.", groomed: "updated",
    source: "Source", updated: "Data updated", weatherErr: "Weather is unavailable right now.",
    dataErr: "Data is unavailable right now.",
    hours: "Hours", slopes: "Slopes open", lifts: "Lifts open", dayPass: "Day pass",
    adult: "adult", student: "student", noStudent: "no student price", online: "online",
    buy: "Buy pass", closedTrip: "Closed", noReport: "no recent slope report", report: "report",
    under6: "under 6 free", slopeSrc: "Open slopes: skiresort.info", resortToday: "Levi today",
    snowDepth: "Snow depth", aurora: "Aurora tonight", auroraLv: ["low", "moderate", "good"],
    auroraWhy: (kp, cc) => `Kp forecast max ${kp} · cloud cover ${cc}%`, auroraNote: "Best around 21–02 when the sky is dark and clear.",
    cams: "Webcams", camNote: "Fintraffic road weather cameras, updated about every 10 minutes. Tap an image to enlarge.",
    leviTracks: (g, n) => `Levi tracks (${g}/${n} routes groomed)`, yllasTracks: (o, n) => `Ylläs tracks (${o}/${n} km open)`,
    yllasNote: "Ylläs publishes only the total of open tracks. Route-level status is on the map.", openMap: "Open track map", parts: "sections groomed",
    resortCams: "Ski resort webcams", moreCams: "Show other cameras", prevDay: "Previous day", nextDay: "Next day",
    places: "Things to do nearby", placesNote: "Straight-line distance from the cabin. Check opening hours before you go (checked 20 Dec 2026).",
    evToday: "Today", evSoon: "Next 7 days", evLong: "All holiday long", more: "Show more", noEvents: "No events.",
  },
};
// FMI status words from ladulle.fi, translated for the English view.
const TRACK_EN = { "Suljettu": "Closed", "Huono": "Poor", "Tyydyttävä": "Fair", "Hyvä": "Good",
  "Erinomainen": "Excellent", "Kunnostettu": "Groomed", "Ei tietoa": "No info",
  "Osittain kunnostettu": "Partly groomed", "Ei kunnostettu": "Not groomed" };

let lang = localStorage.getItem("lang") || (navigator.language.startsWith("fi") ? "fi" : "en");
const t = (k) => T[lang][k];
const $ = (id) => document.getElementById(id);

function el(tag, attrs = {}, ...kids) {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k === "class") n.className = v; else if (k === "text") n.textContent = v; else n.setAttribute(k, v);
  }
  for (const c of kids) if (c != null) n.append(c);
  return n;
}

// ---------------------------------------------------------------- dates ----
function params() { return new URLSearchParams(location.search); }
function testDate() { return params().get("date"); }
function helsinkiISO(d = new Date()) {
  return new Intl.DateTimeFormat("sv-SE", { timeZone: TZ }).format(d); // YYYY-MM-DD
}
function todayISO() { return testDate() || helsinkiISO(); }
function fmtDate(iso, opts = { weekday: "long", day: "numeric", month: "numeric" }) {
  const [y, m, d] = iso.split("-").map(Number);
  return new Intl.DateTimeFormat(lang === "fi" ? "fi-FI" : "en-GB", { ...opts, timeZone: "UTC" })
    .format(new Date(Date.UTC(y, m - 1, d)));
}
function daysBetween(a, b) {
  return Math.round((Date.parse(b + "T00:00:00Z") - Date.parse(a + "T00:00:00Z")) / 864e5);
}
function tick() {
  const now = new Date();
  const time = new Intl.DateTimeFormat(lang === "fi" ? "fi-FI" : "en-GB",
    { timeZone: TZ, hour: "2-digit", minute: "2-digit" }).format(now);
  $("clock").textContent = `${fmtDate(todayISO())} · ${time}${testDate() ? " (test)" : ""}`;
}

// -------------------------------------------------------------- weather ----
const SYM = {
  1: ["Selkeää", "Clear"], 2: ["Puolipilvistä", "Partly cloudy"], 3: ["Pilvistä", "Cloudy"],
  21: ["Heikkoja sadekuuroja", "Light showers"], 22: ["Sadekuuroja", "Showers"],
  23: ["Voimakkaita sadekuuroja", "Heavy showers"], 31: ["Heikkoa vesisadetta", "Light rain"],
  32: ["Vesisadetta", "Rain"], 33: ["Voimakasta vesisadetta", "Heavy rain"],
  41: ["Heikkoja lumikuuroja", "Light snow showers"], 42: ["Lumikuuroja", "Snow showers"],
  43: ["Voimakkaita lumikuuroja", "Heavy snow showers"], 51: ["Heikkoa lumisadetta", "Light snow"],
  52: ["Lumisadetta", "Snow"], 53: ["Voimakasta lumisadetta", "Heavy snow"],
  61: ["Ukkoskuuroja", "Thundershowers"], 62: ["Voimakkaita ukkoskuuroja", "Heavy thundershowers"],
  63: ["Ukkosta", "Thunder"], 64: ["Voimakasta ukkosta", "Heavy thunder"],
  71: ["Heikkoja räntäkuuroja", "Light sleet showers"], 72: ["Räntäkuuroja", "Sleet showers"],
  73: ["Voimakkaita räntäkuuroja", "Heavy sleet showers"], 81: ["Heikkoa räntäsadetta", "Light sleet"],
  82: ["Räntäsadetta", "Sleet"], 83: ["Voimakasta räntäsadetta", "Heavy sleet"],
  91: ["Utua", "Haze"], 92: ["Sumua", "Fog"],
};
const symText = (code) => SYM[Math.round(code)] || ["", ""];
// Simple line icons (no emoji). Static SVG strings only.
const ICON = {
  sun: '<circle cx="12" cy="12" r="4.5"/><path d="M12 2v2.5M12 19.5V22M2 12h2.5M19.5 12H22M4.9 4.9l1.8 1.8M17.3 17.3l1.8 1.8M4.9 19.1l1.8-1.8M17.3 6.7l1.8-1.8"/>',
  partly: '<circle cx="8.5" cy="8.5" r="3.5"/><path d="M8.5 2v1.5M2 8.5h1.5M3.9 3.9l1 1M13.1 3.9l-1 1"/><path d="M7 19h10a4 4 0 0 0 0-8 5 5 0 0 0-9.6 1.5A3.3 3.3 0 0 0 7 19z"/>',
  cloud: '<path d="M6 18h11a4.5 4.5 0 0 0 0-9 6 6 0 0 0-11.4 1.8A3.6 3.6 0 0 0 6 18z"/>',
  rain: '<path d="M6 14h11a4 4 0 0 0 0-8 5.5 5.5 0 0 0-10.5 1.6A3.2 3.2 0 0 0 6 14z"/><path d="M8 17l-1 3M12 17l-1 3M16 17l-1 3"/>',
  snow: '<path d="M6 14h11a4 4 0 0 0 0-8 5.5 5.5 0 0 0-10.5 1.6A3.2 3.2 0 0 0 6 14z"/><path d="M8 18h.01M12 20h.01M16 18h.01M10 21.5h.01M14 21.5h.01" stroke-width="2.6"/>',
  sleet: '<path d="M6 14h11a4 4 0 0 0 0-8 5.5 5.5 0 0 0-10.5 1.6A3.2 3.2 0 0 0 6 14z"/><path d="M8 17l-1 3M14 17l-1 3"/><path d="M11 19h.01M17 19h.01" stroke-width="2.6"/>',
  thunder: '<path d="M6 14h11a4 4 0 0 0 0-8 5.5 5.5 0 0 0-10.5 1.6A3.2 3.2 0 0 0 6 14z"/><path d="M12 15l-2 4h3l-2 4"/>',
  fog: '<path d="M4 9h16M3 13h18M5 17h14"/>',
};
function iconType(code) {
  const c = Math.round(code);
  if (c === 1) return "sun"; if (c === 2) return "partly"; if (c === 3) return "cloud";
  if (c >= 21 && c <= 33) return "rain"; if (c >= 41 && c <= 53) return "snow";
  if (c >= 61 && c <= 64) return "thunder"; if (c >= 71 && c <= 83) return "sleet"; if (c >= 91) return "fog";
  return "cloud";
}
function icon(code, size = 24) {
  const s = document.createElement("span");
  s.className = "wi";
  s.innerHTML = `<svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON[iconType(code)]}</svg>`;
  return s;
}

async function fmiSeries(query) {
  const r = await fetch(FMI + "&" + query);
  if (!r.ok) throw new Error("FMI " + r.status);
  const xml = new DOMParser().parseFromString(await r.text(), "text/xml");
  const out = {}; // time -> {param: value}
  for (const e of xml.getElementsByTagNameNS("*", "BsWfsElement")) {
    const time = e.getElementsByTagNameNS("*", "Time")[0].textContent;
    const p = e.getElementsByTagNameNS("*", "ParameterName")[0].textContent;
    const v = parseFloat(e.getElementsByTagNameNS("*", "ParameterValue")[0].textContent);
    (out[time] ||= {})[p] = v;
  }
  return Object.entries(out).sort(([a], [b]) => a.localeCompare(b));
}

async function forecast(lat, lon, hours = 24) {
  const start = new Date(); start.setMinutes(0, 0, 0);
  const end = new Date(start.getTime() + hours * 3600e3);
  return fmiSeries(`storedquery_id=fmi::forecast::edited::weather::scandinavia::point::simple` +
    `&latlon=${lat},${lon}&parameters=Temperature,WeatherSymbol3,WindSpeedMS,FeelsLike,TotalCloudCover` +
    `&timestep=60&starttime=${start.toISOString()}&endtime=${end.toISOString()}`);
}

async function loadWeather() {
  const box = $("weather");
  try {
    const [fc, obs] = await Promise.all([
      forecast(CABIN.lat, CABIN.lon, 24),
      fmiSeries("storedquery_id=fmi::observations::weather::simple&place=Muonio&maxlocations=1" +
        "&parameters=t2m,ws_10min,snow_aws&starttime=" + new Date(Date.now() - 3 * 3600e3).toISOString())
        .catch(() => []),
    ]);
    if (!fc.length) throw new Error("empty forecast");
    const lastObs = {};
    for (const [time, v] of obs) for (const [k, x] of Object.entries(v)) if (!isNaN(x)) lastObs[k] = [x, time];
    const [, first] = fc[0];
    const temp = lastObs.t2m ? lastObs.t2m[0] : first.Temperature;
    const [fi, en] = symText(first.WeatherSymbol3);
    box.className = "";
    box.replaceChildren(
      el("div", { class: "now" },
        el("div", { class: "icon" }, icon(first.WeatherSymbol3, 52)),
        el("div", {},
          el("div", { class: "temp", text: `${Math.round(temp)}°C` }),
          el("div", { text: lang === "fi" ? fi : en }),
          el("div", { class: "muted small", text:
            `${t("feels")} ${Math.round(first.FeelsLike)}° · ${t("wind")} ${Math.round(first.WindSpeedMS)} m/s` }))),
      el("div", { class: "tiles" },
        el("div", { class: "tile" }, el("div", { class: "k", text: t("snowDepth") }),
          el("div", { class: "v", text: lastObs.snow_aws && lastObs.snow_aws[0] >= 0 ? `${Math.round(lastObs.snow_aws[0])} cm` : "–" }),
          el("div", { class: "muted small", text: "Muonio, FMI" })),
        auroraTile(fc)),
      el("div", { class: "hours" }, ...fc.filter((_, i) => i % 2 === 0).slice(0, 12).map(([time, v]) =>
        el("div", {},
          el("div", { class: "muted", text: new Date(time).toLocaleTimeString("fi-FI", { timeZone: TZ, hour: "2-digit" }) }),
          el("div", { class: "i" }, icon(v.WeatherSymbol3, 22)),
          el("div", { text: `${Math.round(v.Temperature)}°` })))),
      el("div", { class: "muted small", text: `FMI · Ilmatieteen laitos` +
        (lastObs.t2m ? ` · ${t("obsAt")} Muonio ${new Date(lastObs.t2m[1]).toLocaleTimeString("fi-FI", { timeZone: TZ, hour: "2-digit", minute: "2-digit" })}` : "") }),
    );
  } catch (e) {
    console.error(e);
    box.className = "muted";
    box.textContent = t("weatherErr");
  }
}

// --------------------------------------------------------------- aurora ----
// Chance = the weaker of (a) geomagnetic activity, NOAA's 3-hourly Kp forecast
// for tonight, and (b) FMI's forecast cloud cover at the cabin, 18-03 local.
// At 68°N even Kp 1-2 often gives auroras overhead, so the thresholds are low.
let kpData = null;
async function loadKp() {
  try {
    const r = await fetch("https://services.swpc.noaa.gov/products/noaa-planetary-k-index-forecast.json");
    kpData = (await r.json()).map((x) => ({ t: Date.parse(x.time_tag + "Z"), kp: +x.kp }));
  } catch (e) { kpData = null; }
}
function tonightWindow() {
  // 18:00 today to 03:00 tomorrow, Helsinki time (UTC+2 in winter).
  const d = helsinkiISO();
  const start = Date.parse(d + "T16:00:00Z");
  const now = Date.now();
  const s = now > start + 11 * 3600e3 ? start + 864e5 : start; // after 03:00 -> next night
  return [Math.max(s, now - 3600e3), s + 9 * 3600e3];
}
function auroraTile(fc) {
  const tile = el("div", { class: "tile" }, el("div", { class: "k", text: t("aurora") }));
  const [a, b] = tonightWindow();
  const clouds = fc.filter(([time]) => { const x = Date.parse(time); return x >= a && x <= b; })
    .map(([, v]) => v.TotalCloudCover).filter((v) => !isNaN(v));
  const kps = (kpData || []).filter((x) => x.t + 3 * 3600e3 > a && x.t <= b).map((x) => x.kp);
  if (!kps.length) { tile.append(el("div", { class: "v", text: "–" })); return tile; }
  const kp = Math.max(...kps);
  const cc = clouds.length ? Math.round(clouds.reduce((s, v) => s + v, 0) / clouds.length) : null;
  const act = kp >= 3 ? 2 : kp >= 1 ? 1 : 0;
  const sky = cc == null ? 2 : cc < 40 ? 2 : cc < 75 ? 1 : 0;
  const lv = Math.min(act, sky);
  tile.append(el("div", { class: `v lv${lv}`, text: t("auroraLv")[lv] }),
    el("div", { class: "muted small", text: t("auroraWhy")(kp.toFixed(1), cc == null ? "?" : cc) }),
    el("div", { class: "muted small", text: t("auroraNote") }));
  return tile;
}

// --------------------------------------------------------------- places ----
// Curated suggestions within ~70 km. Checked 20.12.2026 from the linked pages.
const PLACES = [
  { name: "Arctic Sauna World", lat: 67.946, lon: 24.055,
    fi: "Teemasaunat ja avanto Jerisjärvellä, Jeris Lakeside Resort. Liput myyntiin 2 vk etukäteen, 2 h kerrallaan.",
    en: "Themed saunas and an ice hole on Lake Jerisjärvi at Jeris Lakeside Resort. Tickets go on sale 2 weeks ahead, 2 h per visit.",
    url: "https://harriniva.fi/arctic-sauna-world" },
  { name: "Pallastunturi Gate", lat: 68.047, lon: 24.062,
    fi: "Kansallispuiston uusi opastuspiste Pallaksella, auki 24/7 ja maksuton: näyttely, reitti- ja lumivyörytiedot. Lähtöpaikka Pallaksen hiihto- ja lumikenkäreiteille.",
    en: "New national park gateway at Pallas, open 24/7 and free: exhibition, trail and avalanche info. Start point for Pallas ski and snowshoe trails.",
    url: "https://www.luontoon.fi/en/news/open-doors-24-7-hikers-can-now-use-the-unique-pallastunturi-gate-in-muonio-independently" },
  { name: "Harrinivan husky- ja moottorikelkkasafarit", nameEn: "Harriniva husky and snowmobile safaris", lat: 67.932, lon: 23.69,
    fi: "Husky-, moottorikelkka-, lumikenkä- ja revontuliretkiä Muoniossa. Varaus verkossa.",
    en: "Husky, snowmobile, snowshoe and aurora trips in Muonio. Book online.",
    url: "https://harriniva.fi/en/harriniva/winter/" },
  { name: "Torassiepin porotila", nameEn: "Torassieppi reindeer farm", lat: 67.87, lon: 24.13,
    fi: "Harrinivan porotila Torassiepissä, sopii koko perheelle.",
    en: "Harriniva's reindeer farm at Torassieppi, good for the whole family.",
    url: "https://harriniva.fi/en/harriniva/winter/" },
  { name: "Olos", lat: 67.913, lon: 23.93,
    fi: "Lähin rinne (4 hissiä) ja Oloksen ladut. Rinteet auki 19.12.–6.1. klo 11–17.",
    en: "Nearest downhill slopes (4 lifts) and the Olos ski tracks. Slopes open 19 Dec–6 Jan, 11–17.",
    url: "https://www.laplandhotels.com/EN/ski-resorts/ski-resort-olos" },
  { name: "Pilkkiminen Muonionjoella", nameEn: "Ice fishing on the Muonio river", lat: 67.95, lon: 23.68,
    fi: "Harjuksen pilkkiä joella tai järven jäällä. Opastettuja retkiä mm. Harrinivalta.",
    en: "Ice fishing for grayling on the river or lake ice. Guided trips from e.g. Harriniva.",
    url: "https://lapland.fi/visit/muonio-olos-pallas-finland-mountain" },
  { name: "Kellokas, Äkäslompolo", lat: 67.596, lon: 24.212,
    fi: "Yllästunturin luontokeskus: näyttelyt ja retkivinkit, vapaa pääsy. Arkisin, suljettu joulun pyhinä.",
    en: "Yllästunturi visitor centre: exhibitions and trail tips, free entry. Weekdays, closed over Christmas.",
    url: "https://www.luontoon.fi/en/services/yllastunturi-visitor-centre-kellokas-nature-center-3626-en" },
  { name: "Ylläksen saunagondoli", nameEn: "Ylläs sauna gondola", lat: 67.575, lon: 24.22,
    fi: "Maailman ainoa saunagondoli Ylläksellä – varattava etukäteen.",
    en: "The world's only sauna gondola at Ylläs – book ahead.",
    url: "https://ski.yllas.fi/en/slopes-and-lifts/" },
  { name: "Jounin Kauppa, Äkäslompolo", lat: 67.606, lon: 24.16,
    fi: "Tunnettu kyläkauppa ja nähtävyys, kätevä pysähdys Ylläksen päivänä.",
    en: "Famous village shop and sight, a handy stop on the Ylläs day.",
    url: "https://yllas.fi/tapahtumat/" },
  { name: "Levi: Leevilandia ja joulumarkkinat", nameEn: "Levi: Leevilandia and Christmas market", lat: 67.804, lon: 24.809,
    fi: "Leevilandia-perhepuiston joulu- ja uudenvuoden ohjelma 14.12.–6.1. ja Levin joulumarkkinat 6.1. asti.",
    en: "Leevilandia family park Christmas & New Year programme 14 Dec–6 Jan and the Levi Christmas market until 6 Jan.",
    url: "https://www.levi.fi/en/events/" },
];
function distKm(a, b) {
  const R = 6371, r = Math.PI / 180;
  const dLat = (b.lat - a.lat) * r, dLon = (b.lon - a.lon) * r;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}
function renderPlaces() {
  const items = PLACES.map((p) => ({ ...p, km: distKm(CABIN, p) })).sort((a, b) => a.km - b.km);
  $("places").replaceChildren(
    el("ul", { class: "tracks" }, ...items.map((p) => el("li", {},
      el("div", {}, el("a", { href: p.url, target: "_blank", rel: "noopener", text: lang === "en" && p.nameEn ? p.nameEn : p.name }),
        el("div", { class: "small", text: p[lang] })),
      el("span", { class: "muted small nowrap", text: `${Math.max(1, Math.round(p.km))} km` })))),
    el("p", { class: "muted small", text: t("placesNote") }));
}

// ------------------------------------------------------------ data files ----
async function getJSON(name) {
  const r = await fetch(`data/${name}?v=${Date.now()}`);
  if (!r.ok) throw new Error(name + " " + r.status);
  return r.json();
}
const data = {};

// The sheet uses pale pastel fills; keep each pair's hue but make it vivid.
function vivid(hex) {
  const n = parseInt(hex, 16), r = (n >> 16) / 255, g = ((n >> 8) & 255) / 255, b = (n & 255) / 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min;
  let h = 0;
  if (d) h = max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  h = Math.round(h * 60 + 360) % 360;
  return [`hsl(${h} 78% 58%)`, "#0b0e16"];
}

function renderDay() {
  const sheet = data.sheet;
  const banner = $("banner"), box = $("day");
  banner.hidden = true;
  box.replaceChildren();
  if (!sheet || sheet.error) { box.append(el("p", { class: "muted", text: t("dataErr") })); return; }
  const today = todayISO();
  const idx = sheet.days.findIndex((d) => d.date === today);
  const isReal = today === helsinkiISO();
  const label = isReal ? t("today") : fmtDate(today, { weekday: "short", day: "numeric", month: "numeric" });
  $("day-title").textContent = idx >= 0 ? `${label} · ${t("dayN")(idx + 1, sheet.days.length)}` : label;
  $("day-prev").disabled = idx === 0 || today <= sheet.start && idx < 0;
  $("day-next").disabled = idx === sheet.days.length - 1 || today >= sheet.end && idx < 0;
  $("day-prev").setAttribute("aria-label", t("prevDay"));
  $("day-next").setAttribute("aria-label", t("nextDay"));

  if (idx < 0) {
    banner.hidden = false;
    const before = today < sheet.start;
    banner.innerHTML = before ? `<div>${t("before")(daysBetween(today, sheet.start))}</div>` : `<div>${t("after")}</div>`;
    if (before) banner.append(el("p", { class: "muted small", text: t("beforeSub")(fmtDate(sheet.start)) }));
    box.append(el("p", { class: "muted", text: t("notTrip") }));
    return;
  }
  const d = sheet.days[idx];
  const row = (k, ...v) => el("div", { class: "row" }, el("div", { class: "k", text: k }), el("div", {}, ...v));
  const cookTag = (name) => {
    const p = (sheet.legend || []).find((x) => x.name === name);
    const tag = el("span", { class: "cook", text: name });
    if (p && p.color) { const [bg, fg] = vivid(p.color); tag.style.background = bg; tag.style.color = fg; }
    return tag;
  };
  const meal = (text, cook) => el("div", {}, el("div", { text: text || "–" }),
    cook ? cookTag(cook) : null);
  box.append(
    row(t("activity"), ...(d.activities.length ? d.activities.map((a) => el("div", { text: a })) : [el("div", { text: "–" })])),
    row(t("lunch"), meal(d.lunch, d.lunchCook)),
    row(t("dinner"), meal(d.dinner, d.dinnerCook)),
  );
  if (d.special) box.append(row(t("special"), el("div", { text: d.special })));
  if (!d.lunchCook && !d.dinnerCook && d.cooks && d.cooks.length)
    box.append(row(t("cooks"), ...d.cooks.map(cookTag)));
  if (d.headcount) box.append(row(t("people"), el("div", { text: d.headcount })));
}

let trackArea = "all";
const openState = {};
function keepOpen(id, d) { // remember expanded sections across the 15-minute refresh
  d.open = !!openState[id];
  d.addEventListener("toggle", () => { openState[id] = d.open; });
  return d;
}
function leviYllas(d) {
  const out = [];
  const lv = d.levi;
  if (lv && !lv.error && lv.routes) {
    const g = lv.routes.filter((r) => r.status >= 50).length;
    const item = (r) => el("li", {},
      el("div", {}, el("div", { text: r.title }),
        el("div", { class: "muted small", text: [r.date ? `${t("groomed")} ${new Date(r.date).toLocaleString("fi-FI", { timeZone: TZ, day: "numeric", month: "numeric", hour: "2-digit", minute: "2-digit" })}` : "",
          r.parts ? `${r.partsGroomed}/${r.parts} ${t("parts")}` : ""].filter(Boolean).join(" · ") })),
      el("span", { class: `st ${r.status >= 50 ? "st-good" : r.status >= 30 ? "st-ok" : "st-closed"}`, text: lang === "fi" ? r.statusText : (TRACK_EN[r.statusText] || r.statusText) }));
    out.push(keepOpen("levi", el("details", {}, el("summary", { text: t("leviTracks")(g, lv.routes.length) }),
      el("ul", { class: "tracks" }, ...lv.routes.map(item)),
      el("p", { class: "small" }, el("a", { href: lv.source, target: "_blank", rel: "noopener", text: `${t("openMap")} (ladulle.fi)` })))));
  }
  const yl = d.yllas;
  if (yl && !yl.error) {
    out.push(keepOpen("yllas", el("details", {},
      el("summary", { text: yl.openKm != null ? t("yllasTracks")(yl.openKm, yl.totalKm) : t("yllasTracks")("?", "?") }),
      el("p", { class: "muted small", text: t("yllasNote") }),
      yl.camera ? el("figure", { class: "cam" }, el("img", { src: yl.camera, alt: "Ylläs, Lämpökolmonen", loading: "lazy" }),
        el("figcaption", { text: "Latukamera Lämpökolmonen, Äkäslompolo" })) : null,
      el("p", { class: "small" }, el("a", { href: yl.map, target: "_blank", rel: "noopener", text: `${t("openMap")} (map.yllas.fi)` }),
        " · ", el("a", { href: yl.source, target: "_blank", rel: "noopener", text: "yllas.fi" })))));
  }
  return out;
}
function statusClass(s) { return s === 51 ? "st-groomed" : s >= 50 ? "st-good" : s >= 30 ? "st-ok" : s >= 20 ? "st-bad" : "st-closed"; }
function renderTracks() {
  const box = $("tracks");
  const d = data.tracks;
  if (!d || d.error) {
    box.className = "muted";
    box.replaceChildren(t("dataErr") + " ", el("a", { href: "https://ladulle.fi/fi/muonio", target: "_blank", rel: "noopener", text: "ladulle.fi" }));
    return;
  }
  box.className = "";
  const areas = ["all", "Jeris", "Pallas", "Olos", "Muonio"];
  const tabs = el("div", { class: "tabs" }, ...areas.map((a) => {
    const b = el("button", { type: "button", "aria-pressed": String(a === trackArea), text: a === "all" ? t("all") : a });
    b.addEventListener("click", () => { trackArea = a; renderTracks(); });
    return b;
  }));
  const inArea = d.tracks.filter((x) => trackArea === "all" || x.area === trackArea);
  const item = (x) => el("li", {},
    el("div", {}, el("div", { text: x.title }),
      el("div", { class: "muted small", text:
        [x.date ? `${t("groomed")} ${new Date(x.date).toLocaleString("fi-FI", { timeZone: TZ, day: "numeric", month: "numeric", hour: "2-digit", minute: "2-digit" })}` : "", x.notice || ""].filter(Boolean).join(" · ") })),
    el("span", { class: `st ${statusClass(x.status)}`, text: lang === "fi" ? x.statusText : (TRACK_EN[x.statusText] || x.statusText) }));
  const open = inArea.filter((x) => x.status > 10);
  const closed = inArea.filter((x) => !(x.status > 10));
  const mapFrame = el("details", {}, el("summary", { text: t("map") }));
  mapFrame.addEventListener("toggle", () => {
    if (mapFrame.open && !mapFrame.querySelector("iframe"))
      mapFrame.append(el("iframe", { class: "map", src: "https://ladulle.fi/fi/muonio?embed", title: t("map"), loading: "lazy" }));
  }, { once: false });
  box.replaceChildren(tabs,
    el("h3", { text: t("openOnly") }),
    open.length ? el("ul", { class: "tracks" }, ...open.map(item)) : el("p", { class: "muted", text: t("noneOpen") }),
    closed.length ? el("details", {}, el("summary", { text: `${t("showAll")} (${closed.length})` }), el("ul", { class: "tracks" }, ...closed.map(item))) : null,
    mapFrame,
    el("p", { class: "muted small" }, `${t("source")}: `, el("a", { href: d.source, target: "_blank", rel: "noopener", text: "ladulle.fi" })),
    ...leviYllas(d));
}

const eur = (v) => v == null ? "–" : `${String(v).replace(".", ",")} €`;
function renderResorts() {
  const card = $("resorts-card"), box = $("resorts");
  const d = data.resorts;
  if (!d || d.error) { card.hidden = true; return; }
  card.hidden = false;
  const today = todayISO();
  box.replaceChildren(...d.resorts.map((r) => {
    const live = r.live || {};
    const closed = r.closedUntil && today < r.closedUntil;
    const w = el("div", { class: "muted small", text: "…" });
    forecast(r.lat, r.lon, 1).then((fc) => {
      if (!fc.length) return;
      const v = fc[0][1]; const s = symText(v.WeatherSymbol3);
      w.replaceChildren(icon(v.WeatherSymbol3, 18), ` ${Math.round(v.Temperature)}°C · ${lang === "fi" ? s[0] : s[1]} · ${t("wind")} ${Math.round(v.WindSpeedMS)} m/s`);
    }).catch(() => { w.textContent = ""; });
    const row = (k, ...v) => el("div", { class: "row" }, el("div", { class: "k", text: k }), el("div", {}, ...v));
    const liveTxt = (open, total, unit = "") => open == null ? "–" : `${open}${unit} / ${total}${unit}`;
    const fresh = live.reportDate ? `${t("report")} ${live.reportDate}` : t("noReport");
    const p = r.prices;
    const priceLines = [
      el("div", { text: `${t("adult")} ${eur(p.adult)}` + (p.online ? ` (${t("online")} ${eur(p.online.adult)})` : "") }),
      el("div", { text: `${r.childNote[lang]} ${eur(p.child)}` + (p.online ? ` (${t("online")} ${eur(p.online.child)})` : "") }),
      el("div", { class: "muted small", text: `${p.student == null ? t("noStudent") : t("student") + " " + eur(p.student)} · ${t("under6")}` }),
    ];
    const kids = [
      el("h3", {}, `${r.name} `, closed ? el("span", { class: "st st-closed", text: t("closedTrip") }) : null),
      w,
      row(t("hours"), el("div", { text: r.hours[lang] }),
        r.hoursLink ? el("a", { href: r.hoursLink, target: "_blank", rel: "noopener", class: "small", text: "PDF" }) : null),
      row(t("slopes"), el("div", { text: `${liveTxt(live.slopesKmOpen, live.slopesKmTotal, " km")} · ${t("lifts")} ${liveTxt(live.liftsOpen, live.liftsTotal)}` }),
        el("div", { class: "muted small", text: fresh })),
      row(t("dayPass"), ...priceLines),
    ];
    if (r.todayText) kids.push(el("details", {}, el("summary", { text: t("resortToday") }),
      el("p", { class: "small", text: r.todayText }),
      el("a", { href: r.today, target: "_blank", rel: "noopener", class: "small", text: "levi.fi" })));
    kids.push(el("p", {}, el("a", { href: r.buy, target: "_blank", rel: "noopener", text: `${t("buy")} →` })));
    return el("div", { class: "resort" }, ...kids);
  }), el("p", { class: "muted small", text: t("slopeSrc") }));
}

let evPlace = "all";
function renderEvents() {
  const card = $("events-card"), box = $("events");
  const d = data.events;
  if (!d || d.error) { card.hidden = true; return; }
  card.hidden = false;
  const today = todayISO();
  const plus7 = new Date(Date.parse(today + "T00:00:00Z") + 7 * 864e5).toISOString().slice(0, 10);
  const places = ["all", "Muonio", "Levi", "Ylläs"];
  const tabs = el("div", { class: "tabs" }, ...places.map((p) => {
    const b = el("button", { type: "button", "aria-pressed": String(p === evPlace), text: p === "all" ? t("all") : p });
    b.addEventListener("click", () => { evPlace = p; renderEvents(); });
    return b;
  }));
  const evs = d.events.filter((e) => evPlace === "all" || e.place.startsWith(evPlace));
  const long = (e) => daysBetween(e.start, e.end) > 6;
  const nowEv = evs.filter((e) => e.start <= today && e.end >= today && !long(e));
  const soon = evs.filter((e) => e.start > today && e.start <= plus7 && !long(e));
  const longEv = evs.filter((e) => long(e) && e.end >= today && e.start <= plus7);
  const item = (e) => el("li", {},
    el("div", {}, el("a", { href: e.url, target: "_blank", rel: "noopener", text: e.title }),
      el("div", { class: "muted small", text: `${e.when} · ${e.place}` })));
  const list = (arr) => arr.length ? el("ul", { class: "tracks" }, ...arr.map(item)) : el("p", { class: "muted small", text: t("noEvents") });
  box.replaceChildren(tabs,
    el("h3", { text: t("evToday") }), list(nowEv),
    el("h3", { text: t("evSoon") }), list(soon.slice(0, 8)),
    soon.length > 8 ? el("details", {}, el("summary", { text: `${t("more")} (${soon.length - 8})` }), list(soon.slice(8))) : null,
    longEv.length ? el("details", {}, el("summary", { text: `${t("evLong")} (${longEv.length})` }), list(longEv)) : null,
    el("p", { class: "muted small" }, `${t("source")}: `,
      ...Object.entries(d.sources || {}).flatMap(([k, u], i) => [i ? " · " : "", el("a", { href: u, target: "_blank", rel: "noopener", text: k })])));
}

function renderUpdated() {
  const times = Object.values(data).map((d) => d && d.updated).filter(Boolean).sort();
  $("updated").textContent = times.length ? `${t("updated")} ${times[0].replace("T", " ").slice(0, 16)}` : "";
}

function applyLang() {
  document.documentElement.lang = lang;
  $("lang").textContent = lang === "fi" ? "EN" : "FI";
  for (const n of document.querySelectorAll("[data-i18n]")) {
    const v = T[lang][n.dataset.i18n];
    if (typeof v === "string") n.textContent = v;
  }
}

function renderAll() {
  applyLang(); tick(); renderDay(); renderTracks(); renderUpdated();
  renderResorts(); renderEvents(); renderPlaces(); renderCams();
}

async function loadData() {
  await Promise.all(["sheet", "tracks", "resorts", "events"].map((k) =>
    getJSON(k + ".json").then((v) => { data[k] = v; }).catch(() => { data[k] = data[k] || null; })));
  renderAll();
}

// ------------------------------------------------------------- webcams ----
// Fintraffic open road weather cameras (CC BY 4.0), nearest landscape views.
const CAMS = [
  { id: "C1451508", fi: "Muonio, Äkäsjärvi – maisema", en: "Muonio, Äkäsjärvi – landscape", km: 9 },
  { id: "C1457508", fi: "Muonio – jokimaisema", en: "Muonio – river view", km: 16 },
  { id: "C1459902", fi: "Tie 957 Raattama, Pallaksen pohjoispuoli", en: "Road 957 Raattama, north of Pallas", km: 23 },
  { id: "C1450107", fi: "Äkäslompolo – maisema", en: "Äkäslompolo – landscape", km: 37 },
  { id: "C1454405", fi: "Ylläs – revontulikamera", en: "Ylläs – aurora camera", km: 42 },
  { id: "C1454408", fi: "Ylläksen maisema", en: "Ylläs fell view", km: 42 },
];
const RESORT_CAMS = [
  ["Pallas", "https://www.skiresort.info/ski-resort/pallas/webcams/"],
  ["Olos", "https://www.skiresort.info/ski-resort/olos/webcams/"],
  ["Levi", "https://www.skiresort.info/ski-resort/levi/webcams/"],
  ["Ylläs", "https://ski.yllas.fi/en/slopes-and-lifts/"],
];
let camsExpanded = false;
function cam(c, stamp, cls) {
  const src = `https://weathercam.digitraffic.fi/${c.id}.jpg?t=${stamp}`;
  return el("figure", { class: cls },
    el("a", { href: src, target: "_blank", rel: "noopener" }, el("img", { src, alt: c[lang], loading: "lazy" })),
    el("figcaption", { text: `${c[lang]} · ${c.km} km` }));
}
function camsOpen(d) { // keep the expanded state across the 15-minute refresh
  d.open = camsExpanded;
  d.addEventListener("toggle", () => { camsExpanded = d.open; });
  return d;
}
function renderCams() {
  const stamp = Math.floor(Date.now() / 600e3); // new image every 10 min
  $("cams").replaceChildren(
    cam(CAMS[0], stamp, "cam cam-main"),
    camsOpen(el("details", { id: "cams-more" },
      el("summary", { text: `${t("moreCams")} (${CAMS.length - 1})` }),
      el("div", { class: "cams" }, ...CAMS.slice(1).map((c) => cam(c, stamp, "cam"))))),
    el("p", { class: "muted small", text: t("camNote") }),
    el("p", { class: "small" }, `${t("resortCams")}: `,
      ...RESORT_CAMS.flatMap(([n, u], i) => [i ? " · " : "", el("a", { href: u, target: "_blank", rel: "noopener", text: n })])));
}

// ------------------------------------------------------------------ init ----
function shiftDay(n) {
  const sheet = data.sheet;
  let d = todayISO();
  if (sheet && !sheet.error) {
    if (d < sheet.start) d = n > 0 ? sheet.start : d;
    else if (d > sheet.end) d = n < 0 ? sheet.end : d;
    else d = new Date(Date.parse(d + "T00:00:00Z") + n * 864e5).toISOString().slice(0, 10);
  }
  const p = params();
  d === helsinkiISO() ? p.delete("date") : p.set("date", d);
  const q = p.toString();
  history.replaceState(null, "", q ? "?" + q : location.pathname);
  dateInput.value = todayISO();
  renderAll();
}
$("day-prev").addEventListener("click", () => shiftDay(-1));
$("day-next").addEventListener("click", () => shiftDay(1));
$("lang").addEventListener("click", () => {
  lang = lang === "fi" ? "en" : "fi";
  localStorage.setItem("lang", lang);
  renderAll(); loadWeather();
});
const dateInput = $("test-date");
dateInput.value = todayISO();
dateInput.addEventListener("change", () => {
  const p = params(); dateInput.value ? p.set("date", dateInput.value) : p.delete("date");
  history.replaceState(null, "", "?" + p.toString());
  renderAll();
});
$("test-reset").addEventListener("click", () => {
  history.replaceState(null, "", location.pathname);
  dateInput.value = todayISO(); renderAll();
});

applyLang();
tick(); setInterval(tick, 15e3);
// Weather first; redraw once the Kp forecast (aurora) has arrived.
const refreshWeather = () => { loadWeather(); loadKp().then(loadWeather); };
refreshWeather(); setInterval(refreshWeather, 10 * 60e3);
loadData(); setInterval(loadData, 15 * 60e3);
document.addEventListener("visibilitychange", () => {
  if (!document.hidden) { refreshWeather(); loadData(); }
});
