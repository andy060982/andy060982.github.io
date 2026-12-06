"use strict";
// Overdue Video — static store UI. No framework, no build. Reads one snapshot
// JSON and renders the shelves. Everything personal (lights mode) stays in the
// browser.

const IMG = (path, size = "w342") => path ? `https://image.tmdb.org/t/p/${size}${path}` : null;
const $ = (sel, root = document) => root.querySelector(sel);
const el = (tag, attrs = {}, kids = []) => {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k === "class") n.className = v;
    else if (k === "html") n.innerHTML = v;
    else if (k === "text") n.textContent = v;
    else if (v != null) n.setAttribute(k, v);
  }
  for (const kid of [].concat(kids)) if (kid) n.append(kid);
  return n;
};

let ALL = [];

// Collapse multiple catalog records of the same film (different editions/copies)
// into one card, summing availability and merging formats.
function dedupeByFilm(titles) {
  const byFilm = new Map();
  const loose = [];
  for (const t of titles) {
    const key = t.tmdbId ? `${t.mediaType}:${t.tmdbId}` : null;
    if (!key) { loose.push(t); continue; }
    const cur = byFilm.get(key);
    if (!cur) { byFilm.set(key, { ...t, formats: [...(t.formats || [])] }); continue; }
    cur.copies = {
      total: (cur.copies?.total || 0) + (t.copies?.total || 0),
      in: (cur.copies?.in || 0) + (t.copies?.in || 0),
    };
    for (const f of t.formats || []) if (!cur.formats.includes(f)) cur.formats.push(f);
    cur.onShelf = cur.onShelf || t.onShelf;
    // keep the earliest "added" so New Releases reflects first appearance
    if (t.added && (!cur.added || t.added < cur.added)) cur.added = t.added;
  }
  return [...byFilm.values(), ...loose];
}

init();

async function init() {
  // Restore Lights-on preference.
  try {
    if (localStorage.getItem("ov-theme") === "lights") setTheme("lights");
  } catch {}
  $("#lights").addEventListener("click", () => {
    const next = document.documentElement.getAttribute("data-theme") === "lights" ? "neon" : "lights";
    setTheme(next);
    try { localStorage.setItem("ov-theme", next); } catch {}
  });

  let data;
  try {
    const res = await fetch("data/eilib.json", { cache: "no-store" });
    data = await res.json();
  } catch (e) {
    $("#main").prepend(el("p", { class: "empty", text: "Couldn't load the catalog. Try again in a moment." }));
    return;
  }

  $("#library-name").textContent = data.library?.name || "your library";
  stampFreshness(data.generatedAt);
  // One card per film: the catalog lists each library copy/edition as its own
  // record, so collapse by TMDB id and sum the copies across editions.
  ALL = dedupeByFilm((data.titles || []).filter((t) => t.poster));

  renderNewReleases(ALL);
  renderAisles(ALL);
  wireSearch();
  wireSheet();
  wireDonate();

  // Deep link: #open opens the first title (handy for previews/sharing later).
  if (location.hash === "#open" && ALL.length) openSheet(ALL[0]);
}

function setTheme(mode) {
  document.documentElement.setAttribute("data-theme", mode);
  const btn = $("#lights");
  btn.setAttribute("aria-pressed", String(mode === "lights"));
  btn.textContent = mode === "lights" ? "🌙 Neon" : "💡 Lights";
}

function stampFreshness(iso) {
  const node = $("#freshness");
  if (!iso) { node.textContent = ""; return; }
  const when = new Date(iso);
  const days = Math.floor((Date.now() - when.getTime()) / 86400000);
  const rel = days <= 0 ? "today" : days === 1 ? "yesterday" : `${days} days ago`;
  // Honest wording: availability is a snapshot, not live.
  node.textContent = `shelves last stocked ${rel} · copies shown as of ${when.toLocaleString()}`;
  if (days >= 2) node.textContent += " — may be out of date";
}

function cardOf(t) {
  const inCount = t.copies?.in ?? 0;
  const avail = inCount > 0
    ? el("span", { class: "badge in", text: `${inCount} in` })
    : el("span", { class: "badge out", text: "out" });

  const sleeve = el("span", { class: "sleeve" }, [
    el("span", { class: "sleeve-head" }, [
      el("span", { class: "store", text: "OVERDUE VIDEO" }),
      el("span", { class: "barcode", "aria-hidden": "true" }),
    ]),
    el("span", { class: "rental-band", text: "WEEKLY RENTAL" }),
    el("span", { class: "art" }, [
      el("img", { class: "poster", loading: "lazy", alt: `${t.title} poster`, src: IMG(t.poster) }),
      el("span", { class: "plastic", "aria-hidden": "true" }),
    ]),
    el("span", { class: "case-label" }, [
      el("span", { class: "t", text: t.title }),
      el("span", { class: "sub" }, [
        t.year ? el("span", { text: String(t.year) }) : null,
        t.rating ? el("span", { class: "badge rate", text: `★ ${t.rating.toFixed(1)}` }) : null,
        t.formats?.[0] ? el("span", { class: "badge fmt", text: t.formats[0] }) : null,
        avail,
      ]),
    ]),
  ]);
  const spine = el("span", { class: "case-spine" }, [el("span", { class: "spine-t", text: t.title })]);

  const card = el("button", { class: "case", type: "button", "aria-label": `${t.title}${t.year ? ", " + t.year : ""} — open the case` }, [sleeve, spine]);
  card.addEventListener("click", () => openSheet(t));
  return card;
}

function row(titles) {
  const wall = el("div", { class: "wall" });
  for (const t of titles) wall.append(cardOf(t));
  return wall;
}

function renderNewReleases(titles) {
  const newest = [...titles]
    .sort((a, b) => String(b.added).localeCompare(String(a.added)) || (b.rating ?? 0) - (a.rating ?? 0))
    .slice(0, 18);
  // #new-wall is itself a .wall, so append cards directly.
  $("#new-wall").replaceChildren(...newest.map(cardOf));
}

function renderAisles(titles) {
  const byGenre = new Map();
  for (const t of titles) {
    const g = t.genres?.[0] || "Other";
    if (!byGenre.has(g)) byGenre.set(g, []);
    byGenre.get(g).push(t);
  }
  const genres = [...byGenre.entries()]
    .filter(([, list]) => list.length >= 2)
    .sort((a, b) => b[1].length - a[1].length);

  const container = $("#aisles");
  container.replaceChildren();
  for (const [genre, list] of genres) {
    const section = el("section", { class: "aisle-section" }, [
      el("h2", { class: "aisle-head", text: genre }),
      row(list.sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0))),
    ]);
    container.append(section);
  }
}

function wireSearch() {
  const input = $("#search");
  const aisles = $("#aisles");
  const nr = $("#new-releases");
  const empty = $("#empty");
  let tid;
  input.addEventListener("input", () => {
    clearTimeout(tid);
    tid = setTimeout(() => {
      const q = input.value.trim().toLowerCase();
      if (!q) {
        nr.hidden = false; empty.hidden = true;
        renderAisles(ALL);
        return;
      }
      nr.hidden = true;
      const hits = ALL.filter((t) =>
        t.title.toLowerCase().includes(q) ||
        (t.director && t.director.toLowerCase().includes(q)) ||
        (t.cast || []).some((c) => c.toLowerCase().includes(q))
      );
      aisles.replaceChildren();
      empty.hidden = hits.length > 0;
      if (hits.length) {
        aisles.append(el("section", { class: "aisle-section" }, [
          el("h2", { class: "aisle-head", text: `“${input.value.trim()}” — ${hits.length} on the shelf` }),
          row(hits),
        ]));
      }
    }, 120);
  });
}

// ---------- Donate sheet ----------
// The site is free; donations cover the domain + hosting only (TMDB's terms
// keep this non-commercial, so no ads, no fees, no paid tiers).
function wireDonate() {
  const sheet = $("#donate-sheet");
  const btn = $("#donate");
  let prev = null;
  const close = () => { sheet.hidden = true; if (prev) prev.focus(); };
  btn.addEventListener("click", () => { prev = document.activeElement; sheet.hidden = false; $(".sheet-close", sheet).focus(); });
  sheet.addEventListener("click", (e) => { if (e.target.hasAttribute("data-close")) close(); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !sheet.hidden) close(); });
}

// ---------- Detail sheet ----------
let lastFocus = null;
function wireSheet() {
  const sheet = $("#sheet");
  sheet.addEventListener("click", (e) => { if (e.target.hasAttribute("data-close")) closeSheet(); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !sheet.hidden) closeSheet(); });
}
function openSheet(t) {
  lastFocus = document.activeElement;
  const body = $("#sheet-body");
  const meta = [
    t.year && String(t.year),
    t.runtime && `${t.runtime} min`,
    t.cert,
    t.rating && `★ ${t.rating.toFixed(1)}`,
  ].filter(Boolean).join(" · ");
  const inCount = t.copies?.in ?? 0;
  const availText = inCount > 0
    ? `${inCount} of ${t.copies?.total ?? inCount} copies in at last check`
    : "All copies currently out";

  body.replaceChildren();
  const hero = el("div", { class: "sheet-hero" }, [
    el("img", { alt: `${t.title} poster`, src: IMG(t.poster, "w342") }),
    el("div", {}, [
      el("h3", { id: "sheet-title", text: t.title }),
      el("div", { class: "meta-row" }, [el("span", { class: "sub", text: meta })]),
      el("div", { class: "meta-row" }, (t.formats || []).map((f) => el("span", { class: "badge fmt", text: f }))),
      el("p", { class: "sub", text: availText, style: inCount > 0 ? "color:#39ff88" : "color:#ff6b6b" }),
      t.holdUrl ? el("a", { class: "reserve small", href: t.holdUrl, target: "_blank", rel: "noopener", text: "📼 Reserve at the library →" }) : null,
    ]),
  ]);
  body.append(hero);

  if (t.trailerKey) body.append(trailerBlock(t.trailerKey));
  if (t.overview) body.append(el("p", { class: "overview", text: t.overview }));
  if (t.cast?.length) body.append(el("p", { class: "cast", text: "Starring: " + t.cast.join(", ") + (t.director ? ` · Dir. ${t.director}` : "") }));
  body.append(el("p", { class: "cast", text: (t.genres || []).join(" · ") }));

  const sheet = $("#sheet");
  sheet.hidden = false;
  $(".sheet-close", sheet).focus();
}
function trailerBlock(key) {
  const wrap = el("div", { class: "trailer" });
  const btn = el("button", { class: "play", type: "button", text: "▶ Play trailer" });
  btn.addEventListener("click", () => {
    wrap.replaceChildren(el("iframe", {
      src: `https://www.youtube-nocookie.com/embed/${key}?autoplay=1&rel=0`,
      title: "Trailer", allow: "autoplay; encrypted-media; fullscreen", allowfullscreen: "",
    }));
  });
  wrap.append(btn);
  return wrap;
}
function closeSheet() {
  const sheet = $("#sheet");
  sheet.hidden = true;
  $("#sheet-body").replaceChildren(); // stop any playing trailer
  if (lastFocus) lastFocus.focus();
}
