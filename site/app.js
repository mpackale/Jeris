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
    after: "Reissu on ohi. Kiitos kaikille! ❄️",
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
    evToday: "Tänään", evSoon: "Tulossa 7 päivän aikana", evLong: "Koko loman ajan", noEvents: "Ei tapahtumia.",
  },
  en: {
    weather: "Weather", today: "Today", tracks: "Ski tracks", resorts: "Ski resorts",
    events: "Events", loading: "Loading…", testDate: "Test a date", reset: "Now",
    activity: "Plan", lunch: "Lunch", dinner: "Dinner", special: "Treat",
    people: "People", cooks: "Cooks", cookTbd: "cooks not marked yet",
    dayN: (n, m) => `Trip day ${n}/${m}`,
    before: (d) => `<span class="big">${d}</span> ${d === 1 ? "day" : "days"} to go`,
    beforeSub: (s) => `The trip starts on ${s}. Pick a date below to preview a holiday day.`,
    after: "The trip is over. Thanks, everyone! ❄️",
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
    evToday: "Today", evSoon: "Next 7 days", evLong: "All holiday long", noEvents: "No events.",
  },
};
// FMI status words from ladulle.fi, translated for the English view.
const TRACK_EN = { "Suljettu": "Closed", "Huono": "Poor", "Tyydyttävä": "Fair", "Hyvä": "Good",
  "Erinomainen": "Excellent", "Kunnostettu": "Groomed", "Ei tietoa": "No info" };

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
  1: ["☀️", "Selkeää", "Clear"], 2: ["🌤️", "Puolipilvistä", "Partly cloudy"], 3: ["☁️", "Pilvistä", "Cloudy"],
  21: ["🌦️", "Heikkoja sadekuuroja", "Light showers"], 22: ["🌦️", "Sadekuuroja", "Showers"],
  23: ["🌧️", "Voimakkaita sadekuuroja", "Heavy showers"], 31: ["🌧️", "Heikkoa vesisadetta", "Light rain"],
  32: ["🌧️", "Vesisadetta", "Rain"], 33: ["🌧️", "Voimakasta vesisadetta", "Heavy rain"],
  41: ["🌨️", "Heikkoja lumikuuroja", "Light snow showers"], 42: ["🌨️", "Lumikuuroja", "Snow showers"],
  43: ["🌨️", "Voimakkaita lumikuuroja", "Heavy snow showers"], 51: ["🌨️", "Heikkoa lumisadetta", "Light snow"],
  52: ["❄️", "Lumisadetta", "Snow"], 53: ["❄️", "Voimakasta lumisadetta", "Heavy snow"],
  61: ["⛈️", "Ukkoskuuroja", "Thundershowers"], 62: ["⛈️", "Voimakkaita ukkoskuuroja", "Heavy thundershowers"],
  63: ["🌩️", "Ukkosta", "Thunder"], 64: ["🌩️", "Voimakasta ukkosta", "Heavy thunder"],
  71: ["🌨️", "Heikkoja räntäkuuroja", "Light sleet showers"], 72: ["🌨️", "Räntäkuuroja", "Sleet showers"],
  73: ["🌨️", "Voimakkaita räntäkuuroja", "Heavy sleet showers"], 81: ["🌨️", "Heikkoa räntäsadetta", "Light sleet"],
  82: ["🌨️", "Räntäsadetta", "Sleet"], 83: ["🌨️", "Voimakasta räntäsadetta", "Heavy sleet"],
  91: ["🌫️", "Utua", "Haze"], 92: ["🌫️", "Sumua", "Fog"],
};
const sym = (code) => SYM[Math.round(code)] || ["·", "", ""];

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
    `&latlon=${lat},${lon}&parameters=Temperature,WeatherSymbol3,WindSpeedMS,FeelsLike` +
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
    const [icon, fi, en] = sym(first.WeatherSymbol3);
    box.className = "";
    box.replaceChildren(
      el("div", { class: "now" },
        el("div", { class: "icon", text: icon }),
        el("div", {},
          el("div", { class: "temp", text: `${Math.round(temp)}°C` }),
          el("div", { text: lang === "fi" ? fi : en }),
          el("div", { class: "muted small", text:
            `${t("feels")} ${Math.round(first.FeelsLike)}° · ${t("wind")} ${Math.round(first.WindSpeedMS)} m/s` +
            (lastObs.snow_aws && lastObs.snow_aws[0] >= 0 ? ` · ${t("snow")} ${Math.round(lastObs.snow_aws[0])} cm` : "") }))),
      el("div", { class: "hours" }, ...fc.filter((_, i) => i % 2 === 0).slice(0, 12).map(([time, v]) =>
        el("div", {},
          el("div", { class: "muted", text: new Date(time).toLocaleTimeString("fi-FI", { timeZone: TZ, hour: "2-digit" }) }),
          el("div", { class: "i", text: sym(v.WeatherSymbol3)[0] }),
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

// ------------------------------------------------------------ data files ----
async function getJSON(name) {
  const r = await fetch(`data/${name}?v=${Date.now()}`);
  if (!r.ok) throw new Error(name + " " + r.status);
  return r.json();
}
const data = {};

function renderDay() {
  const sheet = data.sheet;
  const banner = $("banner"), box = $("day");
  banner.hidden = true;
  box.replaceChildren();
  if (!sheet || sheet.error) { box.append(el("p", { class: "muted", text: t("dataErr") })); return; }
  const today = todayISO();
  const idx = sheet.days.findIndex((d) => d.date === today);
  $("day-title").textContent = idx >= 0 ? `${t("today")} · ${t("dayN")(idx + 1, sheet.days.length)}` : t("today");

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
    const tag = el("span", { class: "cook", text: `👩‍🍳 ${name}` });
    if (p && p.color) tag.style.background = "#" + p.color;
    return tag;
  };
  const meal = (text, cook) => el("div", {}, el("div", { text: text || "–" }),
    cook ? cookTag(cook) : (text && !/matkalla/i.test(text) ? el("div", { class: "muted small", text: t("cookTbd") }) : null));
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
function statusClass(s) { return s >= 50 ? "st-good" : s >= 30 ? "st-ok" : s >= 20 ? "st-bad" : "st-closed"; }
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
    el("p", { class: "muted small" }, `${t("source")}: `, el("a", { href: d.source, target: "_blank", rel: "noopener", text: "ladulle.fi" })));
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
      const v = fc[0][1]; const s = sym(v.WeatherSymbol3);
      w.textContent = `${s[0]} ${Math.round(v.Temperature)}°C · ${lang === "fi" ? s[1] : s[2]} · ${t("wind")} ${Math.round(v.WindSpeedMS)} m/s`;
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
    el("h3", { text: t("evSoon") }), list(soon),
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
  renderResorts(); renderEvents();
}

async function loadData() {
  await Promise.all(["sheet", "tracks", "resorts", "events"].map((k) =>
    getJSON(k + ".json").then((v) => { data[k] = v; }).catch(() => { data[k] = data[k] || null; })));
  renderAll();
}

// ------------------------------------------------------------------ init ----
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
loadWeather(); setInterval(loadWeather, 10 * 60e3);
loadData(); setInterval(loadData, 15 * 60e3);
document.addEventListener("visibilitychange", () => {
  if (!document.hidden) { loadWeather(); loadData(); }
});
