// app2-release:checked
var checked_default = { "origin": "https://app2-share-prod.web.app", "backend": "https://ypgplxfatovhwlpfiuzl.supabase.co", "ownerPage": "https://bethmidrach.github.io/chani-journal/", "framePage": "https://app2-share-prod.web.app/phone.html", "roleCallbacks": { "owner": "https://app2-share-prod.web.app/owner.html", "viewer": "https://app2-share-prod.web.app/viewer.html" }, "publicKey": "sb_publishable_BvO03QWZoQMiBaoMpweVQQ_WLubtgSy" };

// privacy-projection.mjs
var storageKeys = Object.freeze({ journal: "hani.journal.v1", gratitude: "hani.gratitude.v1", goalDays: "hani.week-goal-days.v1", bina: "hani.bina-date.v1", dueDates: "hani.duedates.v1" });
var categories = Object.freeze(["today", "wellbeing", "spiritual", "household", "study", "tasks", "shopping"]);
var object = (v) => v !== null && typeof v === "object" && !Array.isArray(v) ? v : {};
var array = (v) => Array.isArray(v) ? v : [];
var yes = (v) => v === true || v === 1;
var count = (v, max) => Number.isInteger(v) && v >= 0 && v <= max ? v : 0;
var short = (v, max) => typeof v === "string" ? v.slice(0, max) : "";
var date = (v) => typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(v)) && new Date(v).toISOString().slice(0, 10) === v;
var time = (v) => typeof v === "string" && /^([01]\d|2[0-3]):[0-5]\d$/.test(v);
var dates = (v, f) => Object.fromEntries(Object.entries(object(v)).filter(([k]) => date(k)).sort(([a], [b]) => a.localeCompare(b)).map(([k, x]) => [k, f(x)]).filter(([, x]) => x !== null));
var flags = (v, n) => array(v).slice(0, n).map(yes);
var item = (v) => ({ label: short(object(v).label, 120), done: yes(object(v).done) });
var items = (v) => array(v).slice(0, 40).map(item);
var meeting = (v) => date(object(v).date) ? { date: v.date, time: time(v.time) ? v.time : "" } : null;
function fromAuthorizedStorage(storage, { prefix: prefix3, selected, includeExisting }) {
  if (typeof prefix3 !== "string" || !["chani-demo:", "chani-journal:"].includes(prefix3)) throw new TypeError("Unknown storage namespace");
  if (includeExisting !== true) throw new Error("Historical data not explicitly allowed; future-only is not implemented");
  if (!Array.isArray(selected) || selected.length === 0 || new Set(selected).size !== selected.length || !selected.every((x) => categories.includes(x))) throw new TypeError("Explicit valid categories required");
  const allow = new Set(selected);
  const read = (k) => {
    const raw = storage.getItem(prefix3 + storageKeys[k]);
    return raw === null ? null : JSON.parse(raw);
  };
  const j = object(read("journal"));
  const out = { journal: {}, gratitude: {}, goalDays: {}, bina: {}, dueDates: [] };
  if (["today", "wellbeing", "spiritual", "household", "tasks"].some((x) => allow.has(x))) {
    out.journal.dates = dates(j.dates, (x) => {
      const d = object(x), q = {};
      if (allow.has("today") || allow.has("wellbeing")) q.water = count(d.water, 1500);
      if (allow.has("today")) q.taskCount = items(d.today).filter((x2) => x2.done).length;
      if (allow.has("wellbeing")) Object.assign(q, { health: flags(d.health, 3), yoga: yes(d.yoga), paperWriting: yes(d.paperWriting) });
      if (allow.has("spiritual")) q.spirit = flags(d.spirit, 6);
      if (allow.has("household")) q.home = flags(d.home, 4);
      if (allow.has("tasks")) q.today = items(d.today);
      const hasSelectedSignal = Object.values(q).some((x2) => Array.isArray(x2) ? x2.some(Boolean) : Boolean(x2));
      return hasSelectedSignal ? q : null;
    });
  }
  if (allow.has("wellbeing")) {
    out.journal.weeks = dates(j.weeks, (x) => {
      const w = object(x);
      const r = { danceSlots: Array.isArray(w.danceSlots) ? flags(w.danceSlots, 2) : [w.dance >= 1, w.dance >= 2], torah: yes(w.torah) };
      return r.torah || r.danceSlots.some(Boolean) ? r : null;
    });
    out.gratitude = dates(read("gratitude"), (x) => {
      const r = typeof x === "string" ? { text: short(x, 140), done: !!x.trim() } : { text: short(object(x).text, 140), done: yes(object(x).done) };
      return r.text || r.done ? r : null;
    });
    out.goalDays = dates(read("goalDays"), (x) => {
      const r = Object.fromEntries(Object.entries(object(x)).filter(([slot2, v]) => ["0", "1", "2"].includes(slot2) && date(v)));
      return Object.keys(r).length ? r : null;
    });
  }
  if (allow.has("household")) out.journal.houseExtra = items(j.houseExtra);
  if (allow.has("study")) {
    const b = object(read("bina"));
    out.bina = Object.fromEntries([["meeting", meeting(b.meeting ?? b)], ["zoom", meeting(b.zoom)]].filter(([, v]) => v));
    out.journal.courseTotal = count(j.courseTotal, 60);
    out.journal.courses = flags(j.courses, out.journal.courseTotal);
    out.journal.courseTopics = array(j.courseTopics).slice(0, out.journal.courseTotal).map((x) => short(x, 120));
  }
  if (allow.has("tasks")) {
    out.journal.future = items(j.future);
    out.dueDates = array(read("dueDates")).slice(0, out.journal.future.length).map((v) => date(v) ? v : null);
  }
  if (allow.has("shopping")) {
    out.journal.shopping = items(j.shopping);
    out.journal.wishlist = items(j.wishlist);
  }
  if (new TextEncoder().encode(JSON.stringify(out)).byteLength > 475e3) throw new RangeError("Selected journal snapshot exceeds safe staging size");
  return out;
}

// reader-snapshot.mjs
var dailyOnly = /* @__PURE__ */ new Set(["today", "wellbeing", "spiritual", "household", "tasks"]);
var label = { today: "\u05D4\u05D9\u05D5\u05DD \u05E9\u05DC\u05D9", wellbeing: "\u05D1\u05E8\u05D9\u05D0\u05D5\u05EA \u05D5\u05E0\u05E4\u05E9", spiritual: "\u05E8\u05D5\u05D7\u05E0\u05D9\u05D5\u05EA", household: "\u05D1\u05D9\u05EA", study: "\u05DC\u05D9\u05DE\u05D5\u05D3\u05D9\u05DD", tasks: "\u05DE\u05D8\u05DC\u05D5\u05EA", shopping: "\u05E7\u05E0\u05D9\u05D5\u05EA" };
var sectionLabels = Object.freeze(label);
var marks = (arr, names) => names.filter((_, i) => arr?.[i]).join(", ");
var day = (v) => typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(v)) && new Date(v).toISOString().slice(0, 10) === v;
var ilList = (n) => new Intl.NumberFormat("he-IL").format(n);
function captureExcludedDates(storage, { prefix: prefix3, selected }) {
  if (!["chani-demo:", "chani-journal:"].includes(prefix3)) throw new TypeError("Unknown storage namespace");
  if (!Array.isArray(selected) || !selected.length || selected.some((c) => !dailyOnly.has(c))) throw new TypeError("Dated categories required");
  const j = JSON.parse(storage.getItem(prefix3 + "hani.journal.v1") ?? "{}") ?? {};
  const gratitude2 = selected.includes("wellbeing") ? JSON.parse(storage.getItem(prefix3 + "hani.gratitude.v1") ?? "{}") ?? {} : {};
  return [...new Set([...Object.keys(j.dates ?? {}), ...Object.keys(gratitude2)].filter(day))].sort();
}
function readerSnapshot(storage, { prefix: prefix3, selected, includeExisting, afterCivilDate, knownPreExistingDays }) {
  if (!Array.isArray(selected) || !selected.length || !selected.every((c) => categories.includes(c)) || new Set(selected).size !== selected.length) throw new TypeError("Explicit categories required");
  if (typeof includeExisting !== "boolean") throw new TypeError("Explicit history choice required");
  if (!["chani-demo:", "chani-journal:"].includes(prefix3)) throw new TypeError("Unknown storage namespace");
  const onlyNew = !includeExisting;
  if (onlyNew && (!day(afterCivilDate) || selected.some((c) => !dailyOnly.has(c)) || !Array.isArray(knownPreExistingDays) || knownPreExistingDays.some((x2) => !day(x2)))) throw new TypeError("Future-only needs the verified consent day, existing date baseline, and date-scoped categories");
  const exclude = new Set(onlyNew ? knownPreExistingDays : []);
  const actualStorage = onlyNew ? { getItem: (key) => {
    if (!["hani.journal.v1", "hani.gratitude.v1"].some((x2) => key === prefix3 + x2)) return null;
    const raw = storage.getItem(key);
    if (raw === null) return null;
    const decoded = JSON.parse(raw);
    const datesOnly = (v) => Object.fromEntries(Object.entries(v ?? {}).filter(([k]) => day(k) && k > afterCivilDate && !exclude.has(k)));
    if (key === prefix3 + "hani.gratitude.v1") return JSON.stringify(datesOnly(decoded));
    return JSON.stringify({ dates: datesOnly(decoded?.dates) });
  } } : storage;
  const x = fromAuthorizedStorage(actualStorage, { prefix: prefix3, selected, includeExisting: true });
  const y = Object.fromEntries(selected.map((c) => [c, []]));
  const add = (category, text2, date4) => {
    if (!y[category] || typeof text2 !== "string" || !text2.trim()) return;
    const record = { text: text2.slice(0, 600) };
    if (day(date4)) record.date = date4;
    if (onlyNew && !record.date) return;
    y[category].push(record);
  };
  const list = (category, items2, dates2, caption, defaultDay) => {
    (items2 ?? []).forEach((p, i) => {
      if (p.label.trim()) add(category, `${caption ? `${caption}: ` : ""}${p.label} \xB7 ${p.done ? "\u05D1\u05D5\u05E6\u05E2" : "\u05E4\u05EA\u05D5\u05D7"}${dates2?.[i] ? ` \xB7 \u05E2\u05D3 ${dates2[i]}` : ""}`, defaultDay);
    });
  };
  for (const [date4, d] of Object.entries(x.journal.dates ?? {})) {
    if (d.water > 0 || d.taskCount > 0) add("today", `${ilList(d.water)} \u05DE\u05F4\u05DC \u05DE\u05D9\u05DD \xB7 ${ilList(d.taskCount)} \u05DE\u05D8\u05DC\u05D5\u05EA \u05E9\u05D1\u05D5\u05E6\u05E2\u05D5`, date4);
    const health = marks(d.health, ["\u05D0\u05E8\u05D5\u05D7\u05D4 \u05DE\u05D6\u05D9\u05E0\u05D4", "\u05D1\u05E8\u05D6\u05DC", "B12"]);
    const wellbeing = [d.water ? `${ilList(d.water)} \u05DE\u05F4\u05DC \u05DE\u05D9\u05DD` : "", health, d.yoga ? "\u05D9\u05D5\u05D2\u05D4" : "", d.paperWriting ? "\u05DB\u05EA\u05D9\u05D1\u05D4 \u05E2\u05DC \u05E0\u05D9\u05D9\u05E8" : ""].filter(Boolean);
    if (wellbeing.length) add("wellbeing", wellbeing.join(" \xB7 "), date4);
    add("spiritual", marks(d.spirit, ["\u05EA\u05E4\u05D9\u05DC\u05D4", "\u05D7\u05D5\u05DE\u05E9", "\u05EA\u05D4\u05D9\u05DC\u05D9\u05DD", "\u05EA\u05E0\u05D9\u05D0", "\u05D4\u05D9\u05D5\u05DD \u05D9\u05D5\u05DD", "\u05E1\u05E4\u05E8 \u05D4\u05DE\u05E6\u05D5\u05D5\u05EA"]), date4);
    add("household", marks(d.home, ["\u05E0\u05D9\u05E7\u05D9\u05D5\u05DF", "\u05DB\u05D1\u05D9\u05E1\u05D5\u05EA", "\u05D0\u05E8\u05D5\u05D7\u05EA \u05E2\u05E8\u05D1", "\u05D6\u05DE\u05DF \u05D0\u05D9\u05DB\u05D5\u05EA \u05E2\u05DD \u05D4\u05D9\u05DC\u05D3\u05D9\u05DD"]), date4);
    list("tasks", d.today, null, null, date4);
  }
  for (const [date4, v] of Object.entries(x.gratitude)) {
    if (v.text || v.done) add("wellbeing", v.text ? `\u05D4\u05D5\u05D3\u05D9\u05D4: ${v.text}` : "\u05E8\u05D2\u05E2 \u05D4\u05D5\u05D3\u05D9\u05D4 \u05E1\u05D5\u05DE\u05DF", date4);
  }
  for (const [week2, w] of Object.entries(x.journal.weeks ?? {})) add("wellbeing", `\u05D9\u05E2\u05D3\u05D9 \u05D4\u05E9\u05D1\u05D5\u05E2 \xB7 \u05E8\u05D9\u05E7\u05D5\u05D3: ${w.danceSlots.filter(Boolean).length} \xB7 \u05E9\u05D9\u05E2\u05D5\u05E8 \u05EA\u05D5\u05E8\u05D4: ${w.torah ? "\u05D1\u05D5\u05E6\u05E2" : "\u05E4\u05EA\u05D5\u05D7"}`, week2);
  for (const dayRecords of Object.values(x.goalDays)) for (const [i, date4] of Object.entries(dayRecords)) add("wellbeing", ["\u05E8\u05D9\u05E7\u05D5\u05D3 \u05E8\u05D0\u05E9\u05D5\u05DF", "\u05E8\u05D9\u05E7\u05D5\u05D3 \u05E9\u05E0\u05D9", "\u05E9\u05D9\u05E2\u05D5\u05E8 \u05EA\u05D5\u05E8\u05D4"][i], date4);
  list("household", x.journal.houseExtra);
  for (const [type, b] of Object.entries(x.bina)) add("study", `${type === "zoom" ? "\u05D6\u05D5\u05DD" : "\u05DE\u05E4\u05D2\u05E9"}${b.time ? ` \xB7 ${b.time}` : ""}`, b.date);
  for (let i = 0; i < (x.journal.courseTotal ?? 0); i++) {
    const topic = x.journal.courseTopics?.[i] || "", done = x.journal.courses?.[i] === true;
    if (topic || done) add("study", `\u05E9\u05D9\u05E2\u05D5\u05E8 ${i + 1}: ${topic ? `${topic} \xB7 ` : ""}${done ? "\u05D1\u05D5\u05E6\u05E2" : "\u05E4\u05EA\u05D5\u05D7"}`);
  }
  list("tasks", x.journal.future, x.dueDates);
  list("shopping", x.journal.shopping, null, "\u05E7\u05E0\u05D9\u05D5\u05EA");
  list("shopping", x.journal.wishlist, null, "\u05E4\u05D9\u05E0\u05D5\u05E7\u05D9\u05DD");
  for (const rows of Object.values(y)) if (rows.length > 1e3) throw new Error("Snapshot exceeds one category limit");
  if (new TextEncoder().encode(JSON.stringify(y)).byteLength > 45e4) throw new Error("Snapshot exceeds staging size");
  return y;
}

// auto-share/consent-clock.mjs
var maxAdjustmentMs = 12e4;
function captureConsentClock(startedAt, localAt = Date.now()) {
  const serverAt = Date.parse(startedAt);
  if (!Number.isFinite(serverAt) || !Number.isSafeInteger(localAt)) return null;
  const shift = serverAt + 1 - localAt;
  return Math.abs(shift) <= maxAdjustmentMs ? { localAt, shift } : null;
}
function consentActionTime(grant, localAt = Date.now()) {
  const start = Date.parse(grant?.starts_at);
  if (!Number.isFinite(start) || !Number.isSafeInteger(localAt)) return null;
  let count2 = localAt;
  if (Object.hasOwn(grant, "clock")) {
    const clock2 = grant.clock;
    if (!clock2 || !Number.isSafeInteger(clock2.localAt) || !Number.isSafeInteger(clock2.shift) || Math.abs(clock2.shift) > maxAdjustmentMs || localAt < clock2.localAt || clock2.localAt + clock2.shift !== start + 1) return null;
    count2 += clock2.shift;
  }
  if (count2 < start || !Number.isFinite(new Date(count2).getTime())) return null;
  return count2;
}

// auto-share/new-notes.mjs
var prefix = "chani-journal:";
var created = "app2CreatedAfterConsentV1";
var date2 = (v) => typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v) && Number.isFinite(Date.parse(v)) && new Date(v).toISOString().slice(0, 10) === v;
var civil = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jerusalem", year: "numeric", month: "2-digit", day: "2-digit" });
function dayAt(stamp) {
  const o = Object.fromEntries(civil.formatToParts(new Date(stamp)).map(({ type, value }) => [type, value]));
  return `${o.year}-${o.month}-${o.day}`;
}
function stampCreatedListItem(item2, grant, now = Date.now) {
  if (!grant || grant.include_existing !== false || !Array.isArray(grant.categories) || !grant.categories.some((k) => ["tasks", "household", "shopping", "today"].includes(k))) return item2;
  const ms = consentActionTime(grant, now());
  if (ms === null) return item2;
  return { ...item2, [created]: { consent: grant.consent, at: new Date(ms).toISOString() } };
}
function automaticProjection(store, range, grant) {
  const { categories: selected, includeExisting, limit: afterCivilDate, baseline: knownPreExistingDays } = range;
  const baseCategories = selected.filter((k) => includeExisting || !["shopping", "study"].includes(k));
  const result = baseCategories.length ? readerSnapshot(store, { prefix, selected: baseCategories, includeExisting, afterCivilDate, knownPreExistingDays }) : {};
  for (const k of selected) if (!Object.hasOwn(result, k)) result[k] = [];
  if (includeExisting) return result;
  const raw = JSON.parse(store.getItem(prefix + "hani.journal.v1") ?? "{}") ?? {};
  const baseline = new Set(knownPreExistingDays);
  const scopeStart = Date.parse(grant.starts_at);
  const stamp = (x) => {
    const p = x?.[created], at = Date.parse(p?.at);
    if (p?.consent !== grant.consent || !Number.isFinite(at) || at < scopeStart || !Number.isFinite(scopeStart)) return null;
    return { at: p.at, day: dayAt(at) };
  };
  function read(type, rows, title = "", scheduled) {
    if (!selected.includes(type) || !Array.isArray(rows)) return;
    for (const item2 of rows.slice(0, 40)) {
      const p = stamp(item2);
      if (!p || typeof item2.label !== "string" || !item2.label.trim() || p.day < afterCivilDate) continue;
      const useDate = scheduled ?? p.day;
      if (!date2(useDate) || useDate < afterCivilDate) continue;
      const text2 = `${title ? `${title}: ` : ""}${item2.label.slice(0, 120)} \xB7 ${item2.done === true ? "\u05D1\u05D5\u05E6\u05E2" : "\u05E4\u05EA\u05D5\u05D7"}`;
      result[type].push({ text: text2, date: useDate, created_at: p.at });
    }
  }
  for (const [d, current] of Object.entries(raw.dates ?? {})) {
    if (!date2(d) || d < afterCivilDate || d > afterCivilDate && !baseline.has(d)) continue;
    read("tasks", current?.today, "", d);
    if (selected.includes("today")) {
      const completed = (Array.isArray(current?.today) ? current.today : []).filter((x) => x?.done === true && stamp(x));
      if (completed.length) result.today.push({ text: `${completed.length} \u05DE\u05D8\u05DC\u05D5\u05EA \u05D7\u05D3\u05E9\u05D5\u05EA \u05E9\u05D1\u05D5\u05E6\u05E2\u05D5`, date: d, created_at: stamp(completed[0]).at });
    }
  }
  read("tasks", raw.future, "\u05DE\u05D8\u05DC\u05D5\u05EA \u05DC\u05DB\u05DE\u05D4 \u05D9\u05DE\u05D9\u05DD");
  read("household", raw.houseExtra, "\u05D1\u05D9\u05EA");
  read("shopping", raw.shopping, "\u05E7\u05E0\u05D9\u05D5\u05EA");
  read("shopping", raw.wishlist, "\u05E4\u05D9\u05E0\u05D5\u05E7\u05D9\u05DD");
  return result;
}

// auto-share/new-activity.mjs
var root = "chani-journal:";
var clock = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jerusalem", year: "numeric", month: "2-digit", day: "2-digit" });
var date3 = (x) => typeof x === "string" && /^\d{4}-\d{2}-\d{2}$/.test(x) && Number.isFinite(Date.parse(x)) && new Date(x).toISOString().slice(0, 10) === x;
var flag = (x) => x === true || x === 1;
var text = (x) => typeof x === "string" ? x.trim().slice(0, 600) : "";
var number = (x, cap) => Number.isInteger(x) && x >= 0 && x <= cap ? x : 0;
var flags2 = (x, size) => Array.from({ length: size }, (_, i) => flag(x?.[i]));
var dated = (k) => date3(k);
function boundedMap(entries, transform) {
  return entries.length > 600 ? null : Object.fromEntries(entries.map(([k, v]) => [k, transform(v)]));
}
var has = (x, k) => Object.hasOwn(x, k);
var civil2 = (t) => {
  const a = Object.fromEntries(clock.formatToParts(new Date(t)).map((x) => [x.type, x.value]));
  return `${a.year}-${a.month}-${a.day}`;
};
function get(store, key) {
  const x = JSON.parse(store.getItem(root + key) ?? "{}");
  return x && typeof x === "object" && !Array.isArray(x) ? x : {};
}
var labels = { health: ["\u05D0\u05E8\u05D5\u05D7\u05D4 \u05DE\u05D6\u05D9\u05E0\u05D4", "\u05D1\u05E8\u05D6\u05DC", "B12"], spirit: ["\u05EA\u05E4\u05D9\u05DC\u05D4", "\u05D7\u05D5\u05DE\u05E9", "\u05EA\u05D4\u05D9\u05DC\u05D9\u05DD", "\u05EA\u05E0\u05D9\u05D0", "\u05D4\u05D9\u05D5\u05DD \u05D9\u05D5\u05DD", "\u05E1\u05E4\u05E8 \u05D4\u05DE\u05E6\u05D5\u05D5\u05EA"], home: ["\u05E0\u05D9\u05E7\u05D9\u05D5\u05DF", "\u05DB\u05D1\u05D9\u05E1\u05D5\u05EA", "\u05D0\u05E8\u05D5\u05D7\u05EA \u05E2\u05E8\u05D1", "\u05D6\u05DE\u05DF \u05D0\u05D9\u05DB\u05D5\u05EA \u05E2\u05DD \u05D4\u05D9\u05DC\u05D3\u05D9\u05DD"], dance: ["\u05E8\u05D9\u05E7\u05D5\u05D3 \u05E8\u05D0\u05E9\u05D5\u05DF", "\u05E8\u05D9\u05E7\u05D5\u05D3 \u05E9\u05E0\u05D9"], goals: ["\u05E8\u05D9\u05E7\u05D5\u05D3 \u05E8\u05D0\u05E9\u05D5\u05DF", "\u05E8\u05D9\u05E7\u05D5\u05D3 \u05E9\u05E0\u05D9", "\u05E9\u05D9\u05E2\u05D5\u05E8 \u05EA\u05D5\u05E8\u05D4"] };
var gratitude = (x) => typeof x === "string" ? { text: text(x), done: !!text(x) } : { text: text(x?.text), done: flag(x?.done) };
var week = (x) => ({ dance: Array.isArray(x?.danceSlots) ? flags2(x.danceSlots, 2) : [number(x?.dance, 2) >= 1, number(x?.dance, 2) >= 2], torah: flag(x?.torah) });
var admission = (m, slot2) => {
  const val = m[slot2] ?? (slot2 === "meeting" ? m : null);
  return date3(val?.date) ? { date: val.date, time: /^\d{2}:\d{2}$/.test(val.time) ? val.time : "" } : null;
};
function sameDay(x) {
  return { water: number(x?.water, 1500), health: flags2(x?.health, 3), spirit: flags2(x?.spirit, 6), home: flags2(x?.home, 4), yoga: flag(x?.yoga), paper: flag(x?.paperWriting) };
}
function captureActivityBaseline(store, grant) {
  const j = get(store, "hani.journal.v1"), info = { day: grant.after_civil_date, consent: grant.consent, flags: sameDay(j.dates?.[grant.after_civil_date]) };
  if (grant.categories.includes("wellbeing")) {
    const gg = gratitude(get(store, "hani.gratitude.v1")[grant.after_civil_date]);
    info.gratitude = !!gg.text || gg.done;
    info.weeks = boundedMap(Object.entries(j.weeks ?? {}).filter(([k]) => dated(k)), week);
    info.goals = boundedMap(Object.entries(get(store, "hani.week-goal-days.v1")).filter(([k]) => dated(k)), (x) => labels.goals.map((_, i) => date3(x?.[i])));
  }
  if (grant.categories.includes("study")) {
    info.courses = Array.from({ length: 60 }, (_, i) => !!text(j.courseTopics?.[i]) || flag(j.courses?.[i]));
    const b = get(store, "hani.bina-date.v1");
    info.study = { meeting: !!admission(b, "meeting"), zoom: !!admission(b, "zoom") };
  }
  return info;
}
function addActivityRows(result, store, grant, baseline, receipts2) {
  if (!baseline || baseline.consent !== grant.consent || baseline.day !== grant.after_civil_date || !baseline.flags || !receipts2 || receipts2.consent !== grant.consent) return;
  const start = Date.parse(grant.starts_at), floor = grant.after_civil_date;
  const journal2 = get(store, "hani.journal.v1");
  const old = baseline.flags, active = sameDay(journal2.dates?.[floor]);
  const dateOf = (key) => {
    const at = receipts2.at?.[key], ms = Date.parse(at);
    return Number.isFinite(ms) && ms >= start ? { at, day: civil2(ms) } : null;
  };
  function push(category, x, p, day3) {
    if (!has(result, category) || !x || !p || !date3(day3) || day3 < floor) return;
    result[category].push({ date: day3, text: x, created_at: p.at });
  }
  const general = dateOf("hani.journal.v1");
  if (general) {
    const names = (k) => labels[k].filter((_, i) => active[k][i] && !old[k]?.[i]).join(" \xB7 ");
    const delta = Math.max(0, active.water - number(old.water, 1500)), w = delta ? `\u05E0\u05D5\u05E1\u05E4\u05D5 ${delta} \u05DE\u05F4\u05DC \u05DE\u05D9\u05DD \u05DE\u05D0\u05D6 \u05EA\u05D7\u05D9\u05DC\u05EA \u05D4\u05E9\u05D9\u05EA\u05D5\u05E3` : "";
    push("today", w, general, floor);
    push("wellbeing", [w, names("health"), active.yoga && !old.yoga ? "\u05D9\u05D5\u05D2\u05D4" : "", active.paper && !old.paper ? "\u05DB\u05EA\u05D9\u05D1\u05D4 \u05E2\u05DC \u05E0\u05D9\u05D9\u05E8" : ""].filter(Boolean).join(" \xB7 "), general, floor);
    push("spiritual", names("spirit"), general, floor);
    push("household", names("home"), general, floor);
    if (has(result, "wellbeing") && baseline.weeks) {
      for (const [weekId, value] of Object.entries(journal2.weeks ?? {})) {
        if (!date3(weekId) || weekId < windowStart(floor) || weekId > general.day) continue;
        const known = baseline.weeks[weekId] ?? { dance: [], torah: false }, now = week(value);
        const next = [...labels.dance.filter((_, i) => now.dance[i] && !known.dance[i]), ...!known.torah && now.torah ? ["\u05E9\u05D9\u05E2\u05D5\u05E8 \u05EA\u05D5\u05E8\u05D4"] : []];
        if (next.length) push("wellbeing", `\u05D9\u05E2\u05D3\u05D9 \u05D4\u05E9\u05D1\u05D5\u05E2: ${next.join(" \xB7 ")}`, general, general.day);
      }
    }
    if (has(result, "study") && Array.isArray(baseline.courses)) {
      const total = number(journal2.courseTotal, 60);
      for (let i = 0; i < total; i++) {
        const topic = text(journal2.courseTopics?.[i]), done = flag(journal2.courses?.[i]);
        if (!baseline.courses[i] && (topic || done)) push("study", `\u05E9\u05D9\u05E2\u05D5\u05E8 ${i + 1}: ${topic ? `${topic.slice(0, 120)} \xB7 ` : ""}${done ? "\u05D1\u05D5\u05E6\u05E2" : "\u05E4\u05EA\u05D5\u05D7"}`, general, general.day);
      }
    }
  }
  const thanks = dateOf("hani.gratitude.v1");
  if (has(result, "wellbeing") && thanks && baseline.gratitude === false) {
    const x = gratitude(get(store, "hani.gratitude.v1")[floor]);
    push("wellbeing", x.text ? `\u05D4\u05D5\u05D3\u05D9\u05D4: ${x.text.slice(0, 140)}` : x.done ? "\u05E8\u05D2\u05E2 \u05D4\u05D5\u05D3\u05D9\u05D4 \u05E1\u05D5\u05DE\u05DF" : "", thanks, floor);
  }
  const goal = dateOf("hani.week-goal-days.v1");
  if (has(result, "wellbeing") && goal && baseline.goals) {
    for (const [k, x] of Object.entries(get(store, "hani.week-goal-days.v1"))) {
      if (!date3(k) || k < windowStart(floor)) continue;
      for (const [i, label2] of labels.goals.entries()) if (!baseline.goals[k]?.[i] && date3(x?.[i]) && x[i] >= floor) push("wellbeing", `\u05D9\u05E2\u05D3 \u05D7\u05D3\u05E9: ${label2}`, goal, x[i]);
    }
  }
  const lesson = dateOf("hani.bina-date.v1");
  if (has(result, "study") && lesson && baseline.study) {
    const b = get(store, "hani.bina-date.v1");
    for (const k of ["meeting", "zoom"]) {
      const x = admission(b, k);
      if (!baseline.study[k] && x && x.date >= floor) push("study", `${k === "zoom" ? "\u05D6\u05D5\u05DD" : "\u05DE\u05E4\u05D2\u05E9"}${x.time ? ` \xB7 ${x.time}` : ""}`, lesson, x.date);
    }
  }
}
function windowStart(day3) {
  const d = /* @__PURE__ */ new Date(`${day3}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() - d.getUTCDay());
  return d.toISOString().slice(0, 10);
}

// production-device-consent.mjs
var slot = "app2-sharing-device-consent-v1";
var groups = /* @__PURE__ */ new Set(["today", "wellbeing", "spiritual", "household", "study", "tasks", "shopping"]);
var dated2 = /* @__PURE__ */ new Set(["today", "wellbeing", "spiritual", "household", "tasks"]);
var uid = (x) => typeof x === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(x);
var day2 = (x) => typeof x === "string" && /^\d{4}-\d{2}-\d{2}$/.test(x) && Number.isFinite(Date.parse(x)) && new Date(x).toISOString().slice(0, 10) === x;
function scope(a) {
  return Array.isArray(a) && a.length > 0 && a.length <= 7 && new Set(a).size === a.length && a.every((k) => groups.has(k));
}
function model(grant, baseline, allowStampedLists = false) {
  if (grant?.active !== true || grant.viewer_matches !== true || !uid(grant.pair_id) || !uid(grant.consent_id) || !scope(grant.categories) || typeof grant.include_existing !== "boolean" || !day2(grant.after_civil_date)) return null;
  if (!grant.include_existing && (!Array.isArray(baseline) || baseline.length > 4e4 || !baseline.every(day2) || grant.categories.some((k) => !dated2.has(k) && !(allowStampedLists && ["shopping", "study"].includes(k))))) return null;
  return { pair: grant.pair_id, consentId: grant.consent_id, categories: [...grant.categories].sort(), includeExisting: grant.include_existing, limit: grant.after_civil_date, baseline: grant.include_existing ? [] : [...new Set(baseline)].sort() };
}
function retainApprovedDeviceScope(store, { grant, baseline, allowStampedLists = false }) {
  const next = model(grant, baseline, allowStampedLists);
  if (!next) throw new Error("Verified sharing approval and date baseline required");
  store.setItem(slot, JSON.stringify(next));
  return Object.freeze(next);
}
function matchApprovedDeviceScope(store, grant, { allowStampedLists = false } = {}) {
  try {
    const stored = JSON.parse(store.getItem(slot) ?? "null");
    if (!stored || typeof stored !== "object") return null;
    const allowed2 = model(grant, stored.baseline, allowStampedLists);
    if (!allowed2 || Object.keys(stored).length !== 6 || stored.pair !== allowed2.pair || stored.consentId !== allowed2.consentId || stored.includeExisting !== allowed2.includeExisting || stored.limit !== allowed2.limit || JSON.stringify(stored.categories) !== JSON.stringify(allowed2.categories) || JSON.stringify(stored.baseline) !== JSON.stringify(allowed2.baseline)) return null;
    return allowed2;
  } catch {
    return null;
  }
}
function forgetApprovedDeviceScope(store, consentId) {
  if (!uid(consentId)) return false;
  try {
    const found = JSON.parse(store.getItem(slot) ?? "null");
    if (found?.consentId !== consentId) return false;
    store.removeItem(slot);
    return true;
  } catch {
    return false;
  }
}

// auto-share/phone-frame.mjs
var ns = "app2-auto-phone-v1";
var uuid = (x) => typeof x === "string" && /^[a-f0-9]{8}-[a-f0-9]{4}-[1-8][a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i.test(x);
var exact = (u) => {
  const out = new URL(u);
  if (out.protocol !== "https:" || out.origin === "null" || out.username || out.password || out.search || out.hash) throw Error("Exact HTTPS endpoint required");
  return out;
};
function openPhoneFrame({ host, framePage, mount, observe = () => {
} }) {
  const url = exact(framePage);
  if (url.origin === host.location.origin) throw Error("Phone frame needs a distinct origin");
  const nonce = host.crypto.randomUUID();
  url.hash = nonce;
  const frame = host.document.createElement("iframe");
  frame.hidden = true;
  frame.title = "App2 trusted-phone connection";
  frame.setAttribute("sandbox", "allow-scripts allow-same-origin");
  frame.referrerPolicy = "no-referrer";
  let alive = true, seq = 0, pending = null, readyResolve;
  const ready = new Promise((resolve) => {
    readyResolve = resolve;
  });
  const on = (e) => {
    if (!alive || e.origin !== url.origin || e.source !== frame.contentWindow || !e.data || e.data.ns !== ns || e.data.nonce !== nonce) return;
    const { type, q, value } = e.data;
    if (type === "booted" && q === 0) {
      readyResolve(true);
      return;
    }
    if (type === "status" && q === 0 && ["saved", "sent", "waiting", "reauthorize"].includes(value)) {
      observe(value);
      return;
    }
    if (pending?.q !== q) return;
    if (type === "answer" || type === "rejected") {
      const p = pending;
      pending = null;
      clearTimeout(p.timer);
      if (type === "answer") p.resolve(value);
      else p.reject(Error("Trusted phone did not verify the request"));
    }
  };
  host.addEventListener("message", on);
  frame.src = url.href;
  mount.append(frame);
  const timeout = new Promise((resolve) => setTimeout(() => resolve(false), 4500));
  async function request(type, value) {
    if (!await Promise.race([ready, timeout]) || !alive || pending || !frame.contentWindow) throw Error("Trusted-phone frame unavailable");
    return new Promise((resolve, reject) => {
      const q = ++seq;
      const timer = setTimeout(() => {
        pending = null;
        reject(Error("Trusted-phone response not received"));
      }, 6500);
      pending = { q, timer, resolve, reject };
      frame.contentWindow.postMessage({ ns, nonce, type, q, value }, url.origin);
    });
  }
  function close() {
    alive = false;
    frame.remove();
    host.removeEventListener("message", on);
    if (pending) {
      clearTimeout(pending.timer);
      pending.reject(Error("Trusted-phone frame closed"));
      pending = null;
    }
  }
  host.addEventListener("pagehide", close, { once: true });
  return { request, close };
}

// auto-share/journal-auto.mjs
var marker = "app2-automatic-approved-v1";
var dirty = "app2-automatic-pending-v1";
var receipts = "app2-automatic-receipts-v1";
var prefix2 = "chani-journal:";
var saveEvent = "app2:automatic-local-save";
var setupNs = "app2-automatic-setup-v1";
var impacted = {
  "hani.journal.v1": ["today", "wellbeing", "spiritual", "household", "study", "tasks", "shopping"],
  "hani.gratitude.v1": ["wellbeing"],
  "hani.week-goal-days.v1": ["wellbeing"],
  "hani.bina-date.v1": ["study"],
  "hani.duedates.v1": ["tasks"]
};
var choices = new Set(Object.values(impacted).flat());
var allowed = (cs, history) => Array.isArray(cs) && cs.length && new Set(cs).size === cs.length && cs.every((k) => choices.has(k)) && typeof history === "boolean";
var matching = (a, b) => JSON.stringify([...a].sort()) === JSON.stringify([...b].sort());
function reportAppSave(key) {
  const name = key?.startsWith(prefix2) ? key.slice(prefix2.length) : "";
  if (Object.hasOwn(impacted, name)) window.dispatchEvent(new CustomEvent(saveEvent, { detail: name }));
}
function serverGrant(g) {
  return { active: true, viewer_matches: true, pair_id: g.pair, consent_id: g.consent, categories: g.categories, include_existing: g.include_existing, after_civil_date: g.after_civil_date };
}
function cachedConfig(store) {
  try {
    const raw = JSON.parse(store.getItem(marker) ?? "null");
    if (!raw || !matchApprovedDeviceScope(store, serverGrant(raw), { allowStampedLists: true })) return null;
    return raw;
  } catch {
    return null;
  }
}
function automaticJournal({ host, journalPage, brokerPage, framePage, mount, show = () => {
} }) {
  const journal2 = exact(journalPage), broker = exact(brokerPage), frame = exact(framePage);
  if (broker.origin !== frame.origin || broker.origin === journal2.origin || host.location.origin !== journal2.origin || host.location.pathname !== journal2.pathname) throw Error("Wrong app2 origin or path");
  const store = host.localStorage;
  let setupPeer = null, setupChan = null, temp = null, setupBusy = false, setupComplete = false, setupSeq = 0, disposed = false;
  let cache = cachedConfig(store), bridge = null, startup = null, ready = false, timer = null, inflight = false, queuedDuring = false;
  if (host.location.hash.startsWith("#app2-auto=")) {
    const supplied = host.location.hash.slice("#app2-auto=".length);
    host.history.replaceState(host.history.state, "", host.location.pathname);
    if (uuid(supplied) && host.opener) {
      setupChan = supplied;
      setupPeer = host.opener;
    }
  }
  function pending(id) {
    try {
      const raw = store.getItem(dirty);
      return raw === id || raw?.startsWith(`${id}:`) ? raw : null;
    } catch {
      return null;
    }
  }
  function mark(id) {
    store.setItem(dirty, `${id}:${host.crypto.randomUUID()}`);
  }
  function clearPending(id, token = pending(id)) {
    if (token && pending(id) === token) store.removeItem(dirty);
  }
  function status(s) {
    if (disposed) return;
    show(s);
  }
  function initialize() {
    if (startup) return startup;
    bridge = openPhoneFrame({ host, framePage, mount, observe(s) {
      if (cache && !temp) status(s);
    } });
    startup = (async () => {
      try {
        const existing = await bridge.request("hello");
        ready = true;
        return existing;
      } catch (e) {
        bridge?.close();
        bridge = null;
        startup = null;
        ready = false;
        throw e;
      }
    })();
    return startup;
  }
  function schedule(delay = 300) {
    if (disposed || setupPeer && !setupComplete || !cache) return;
    if (inflight) {
      queuedDuring = true;
      return;
    }
    clearTimeout(timer);
    timer = setTimeout(() => void pump(), delay);
  }
  function clearTrust(previous) {
    cache = null;
    clearTimeout(timer);
    clearPending(previous.consent);
    store.removeItem(marker);
    store.removeItem(receipts);
    forgetApprovedDeviceScope(store, previous.consent);
  }
  async function pump() {
    if (disposed || inflight || !cache) return;
    inflight = true;
    const g = cache;
    try {
      if (host.navigator?.onLine === false) {
        status(pending(g.consent) ? "waiting" : "saved");
        return;
      }
      const phone = await initialize();
      if (cache !== g || disposed) return;
      if (phone.storage === false) {
        status("blocked");
        return;
      }
      if (phone.authorized !== true || phone.consent !== g.consent) {
        status("reauthorize");
        return;
      }
      const range = matchApprovedDeviceScope(store, serverGrant(g), { allowStampedLists: true });
      if (!range) {
        status("reauthorize");
        return;
      }
      const queued = pending(g.consent);
      if (queued) {
        const snapshot = automaticProjection(store, range, g);
        if (!g.include_existing) addActivityRows(snapshot, store, g, g.activity, JSON.parse(store.getItem(receipts) ?? "null"));
        if (cache !== g || disposed) return;
        const accepted = await bridge.request("snapshot", { consent: g.consent, snapshot });
        if (!["waiting", "sent"].includes(accepted)) {
          status("reauthorize");
          return;
        }
        clearPending(g.consent, queued);
        status(accepted);
      } else {
        const next = await bridge.request("flush");
        status(next);
      }
    } catch {
      status("waiting");
    } finally {
      inflight = false;
      if (queuedDuring) {
        queuedDuring = false;
        schedule();
      }
    }
  }
  function saved(e) {
    const name = e.detail;
    if (!cache || !Object.hasOwn(impacted, name) || !impacted[name].some((k) => cache.categories.includes(k))) return;
    try {
      const ms = cache.include_existing ? Date.now() : consentActionTime(cache);
      if (ms === null) {
        status("clock");
        return;
      }
      const current = JSON.parse(store.getItem(receipts) ?? "null"), at = new Date(ms).toISOString();
      if (!cache.include_existing) store.setItem(receipts, JSON.stringify({ consent: cache.consent, at: { ...current?.consent === cache.consent ? current.at : {}, [name]: at } }));
      mark(cache.consent);
      status("waiting");
      schedule();
    } catch {
      status("saved");
    }
  }
  function storage(e) {
    if (e.storageArea === store && typeof e.key === "string" && e.key.startsWith(prefix2)) saved({ detail: e.key.slice(prefix2.length) });
  }
  function reply(type, seq, value) {
    setupPeer?.postMessage({ ns: setupNs, channel: setupChan, type, seq, value }, broker.origin);
  }
  async function fromSetup(e) {
    if (disposed || !setupPeer || e.source !== setupPeer || e.origin !== broker.origin || !e.data || e.data.ns !== setupNs || e.data.channel !== setupChan || !Object.keys(e.data).every((k) => ["ns", "channel", "type", "seq", "value"].includes(k))) return;
    const { type, seq, value } = e.data;
    if (!Number.isSafeInteger(seq) || seq <= setupSeq || setupBusy) return;
    setupSeq = seq;
    setupBusy = true;
    try {
      if (type === "prepare" && !temp && uuid(value?.pair) && allowed(value?.categories, value?.include_existing)) {
        const phone = await initialize();
        if (phone.storage === false) throw Error("Trusted phone storage unavailable");
        const dated3 = value.categories.filter((k) => !["shopping", "study"].includes(k));
        const baseline = value.include_existing || !dated3.length ? [] : captureExcludedDates(store, { prefix: prefix2, selected: dated3 });
        const p = await bridge.request("prepare");
        if (!uuid(p?.id) || !/^[a-f0-9]{64}$/.test(p?.digest)) throw Error("Unverified phone capability");
        if (cache) clearTrust(cache);
        temp = { pair: value.pair, categories: value.categories, include_existing: value.include_existing, baseline, device: p.id };
        reply("answer", seq, p);
        return;
      }
      if (type === "commit" && temp && value?.pair === temp.pair && value?.device === temp.device && uuid(value?.consent) && temp.include_existing === value.include_existing && allowed(value.categories, value.include_existing) && matching(value.categories, temp.categories)) {
        try {
          if (await bridge.request("commit", value) !== true) throw Error("Trusted phone did not confirm");
          const finalDays = value.categories.filter((k) => !["shopping", "study"].includes(k));
          const finalBaseline = value.include_existing || !finalDays.length ? [] : [.../* @__PURE__ */ new Set([...temp.baseline, ...captureExcludedDates(store, { prefix: prefix2, selected: finalDays })])];
          retainApprovedDeviceScope(store, { grant: serverGrant(value), baseline: finalBaseline, allowStampedLists: true });
          const next = { consent: value.consent, pair: value.pair, categories: [...value.categories], include_existing: value.include_existing, after_civil_date: value.after_civil_date, starts_at: value.starts_at };
          if (!next.include_existing) {
            next.clock = captureConsentClock(next.starts_at);
            if (!next.clock) throw Error("The phone time could not verify the approval time");
            next.activity = captureActivityBaseline(store, next);
          }
          store.removeItem(receipts);
          store.setItem(marker, JSON.stringify(next));
          cache = next;
          startup = Promise.resolve({ authorized: true, consent: next.consent });
          mark(next.consent);
          temp = null;
          setupComplete = true;
          reply("answer", seq, true);
          schedule();
          return;
        } catch (e2) {
          forgetApprovedDeviceScope(store, value.consent);
          store.removeItem(marker);
          try {
            if (!disposed) await bridge?.request("local-stop");
          } catch {
          }
          throw e2;
        }
      }
      if (type === "stop" && cache?.consent === value?.consent) {
        clearTrust(cache);
        if (ready) await bridge.request("local-stop");
        status("saved");
        reply("answer", seq, true);
        return;
      }
      throw Error("Owner approval could not be verified");
    } catch {
      reply("rejected", seq, null);
    } finally {
      setupBusy = false;
    }
  }
  host.addEventListener(saveEvent, saved);
  host.addEventListener("storage", storage);
  host.addEventListener("online", () => schedule(0));
  host.addEventListener("focus", () => schedule(0));
  host.document.addEventListener("visibilitychange", () => {
    if (!host.document.hidden) schedule(0);
  });
  host.addEventListener("pageshow", (e) => {
    if (e.persisted && !setupPeer) host.location.reload();
  });
  host.addEventListener("message", fromSetup);
  host.addEventListener("pagehide", () => {
    disposed = true;
    setupPeer = null;
    temp = null;
    clearTimeout(timer);
  }, { once: true });
  if (setupPeer) reply("ready", 0, null);
  if (cache) schedule(0);
  return Object.freeze({ open() {
    host.open(broker.href, "_blank", "noopener,noreferrer");
  }, pump, stamp: (item2) => stampCreatedListItem(item2, cache) });
}

// auto-share/journal-entry.mjs
var journal = new URL(checked_default.ownerPage);
var here = new URL(location.href);
if (here.origin === journal.origin && here.pathname === journal.pathname) {
  const labels2 = { saved: "\u05E0\u05E9\u05DE\u05E8 \u05D1\u05D8\u05DC\u05E4\u05D5\u05DF", sent: "\u05D4\u05E2\u05D5\u05EA\u05E7 \u05D4\u05DE\u05E9\u05D5\u05EA\u05E3 \u05E0\u05E9\u05DC\u05D7", waiting: "\u05E0\u05E9\u05DE\u05E8 \u05D1\u05D8\u05DC\u05E4\u05D5\u05DF \xB7 \u05DE\u05DE\u05EA\u05D9\u05DF \u05DC\u05E1\u05E0\u05DB\u05E8\u05D5\u05DF", reauthorize: "\u05E0\u05E9\u05DE\u05E8 \u05D1\u05D8\u05DC\u05E4\u05D5\u05DF \xB7 \u05E0\u05D3\u05E8\u05E9 \u05D0\u05D9\u05E9\u05D5\u05E8 \u05DE\u05D7\u05D3\u05E9 \u05DC\u05E9\u05D9\u05EA\u05D5\u05E3", blocked: "\u05E0\u05E9\u05DE\u05E8 \u05D1\u05D8\u05DC\u05E4\u05D5\u05DF \xB7 \u05D4\u05D3\u05E4\u05D3\u05E4\u05DF \u05D7\u05D5\u05E1\u05DD \u05D0\u05EA \u05D0\u05D7\u05E1\u05D5\u05DF \u05D4\u05E9\u05D9\u05EA\u05D5\u05E3", clock: "\u05E0\u05E9\u05DE\u05E8 \u05D1\u05D8\u05DC\u05E4\u05D5\u05DF \xB7 \u05D9\u05E9 \u05DC\u05D1\u05D3\u05D5\u05E7 \u05D0\u05EA \u05D4\u05E9\u05E2\u05D4 \u05D1\u05D8\u05DC\u05E4\u05D5\u05DF \u05DB\u05D3\u05D9 \u05DC\u05E9\u05EA\u05E3" };
  let started = false;
  const start = () => {
    if (started) return;
    started = true;
    const STYLE_ID = "app2-share-style";
    const CSS = [
      ".app2-open-sharing{display:flex;align-items:center;justify-content:space-between;gap:10px;width:100%;min-height:44px;margin:0 0 12px;padding:10px 14px;border:1px solid rgba(72,108,98,.45);border-radius:16px;background:rgba(255,255,255,.74);color:#274640;font:600 .95rem/1.3 system-ui,sans-serif;cursor:pointer;direction:rtl;text-align:right;-webkit-tap-highlight-color:transparent}",
      ".app2-open-sharing:active{background:rgba(255,255,255,.92)}",
      ".app2-open-sharing:focus-visible{outline:3px solid #276b60;outline-offset:3px}",
      ".app2-open-sharing .app2-row-state{font:400 .82rem/1.2 system-ui,sans-serif;color:#5b6f68}",
      ".app2-trust-status{position:fixed;z-index:1200;inset-inline-end:10px;inset-block-end:calc(86px + env(safe-area-inset-bottom, 0px));margin:0;max-width:calc(100% - 20px);border:1px solid #527468;border-radius:8px;background:#f8fff7;color:#183a32;padding:.5rem .7rem;font:600 .9rem/1.3 system-ui;pointer-events:none;direction:rtl}",
      ".app2-notice{position:fixed;z-index:1300;inset-inline:10px;inset-block-end:calc(18px + env(safe-area-inset-bottom, 0px));border:1px solid #486c62;border-radius:14px;background:#f8fff7;color:#183a32;padding:.85rem .9rem;box-shadow:0 10px 26px rgba(20,40,34,.28);direction:rtl;font:400 .95rem/1.45 system-ui,sans-serif}",
      ".app2-notice h2{margin:0 0 .35rem;font:700 1rem/1.25 system-ui,sans-serif;color:#174b45}",
      ".app2-notice p{margin:0 0 .6rem}",
      ".app2-notice button{font:600 .92rem/1.2 system-ui,sans-serif;min-height:40px;padding:6px 14px;border:1px solid #486c62;border-radius:10px;background:#fff;color:#274640;cursor:pointer}"
    ].join("\n");
    const style = () => {
      if (document.getElementById(STYLE_ID)) return;
      const el = document.createElement("style");
      el.id = STYLE_ID;
      el.textContent = CSS;
      (document.head || document.documentElement).append(el);
    };
    const button = document.createElement("button"), notice = document.createElement("p");
    button.id = "app2-open-sharing";
    button.type = "button";
    button.className = "app2-open-sharing";
    const rowLabel = document.createElement("span");
    rowLabel.textContent = "שיתוף היומן עם א\u05F4ש";
    const rowState = document.createElement("span");
    rowState.className = "app2-row-state";
    rowState.textContent = "כבוי";
    button.append(rowLabel, rowState);
    notice.id = "app2-save-status";
    notice.setAttribute("role", "status");
    notice.hidden = true;
    notice.className = "app2-trust-status";
    document.body.append(notice);
    const app = automaticJournal({ host: window, journalPage: checked_default.ownerPage, brokerPage: checked_default.roleCallbacks.owner, framePage: checked_default.framePage, mount: document.body, show: (s) => {
      notice.hidden = false;
      notice.textContent = labels2[s] ?? labels2.saved;
      if (s === "sent") rowState.textContent = "פעיל";
    } });
    button.addEventListener("click", app.open);
    Object.defineProperty(window, "app2ReportEligibleSave", { value: reportAppSave, configurable: false, writable: false });
    Object.defineProperty(window, "app2StampNewListItem", { value: app.stamp, configurable: false, writable: false });
    const NOTICE_KEY = "app2-share-notice-v3";
    const showNotice = () => {
      try { if (localStorage.getItem(NOTICE_KEY)) return; } catch { return; }
      if (document.getElementById("app2-notice")) return;
      style();
      const box = document.createElement("div");
      box.id = "app2-notice";
      box.className = "app2-notice";
      box.setAttribute("role", "dialog");
      box.setAttribute("aria-label", "אפשרות חדשה");
      const h = document.createElement("h2");
      h.textContent = "אפשרות חדשה ביומן";
      const p = document.createElement("p");
      p.textContent = "נוסף כפתור קטן: שיתוף היומן עם א\u05F4ש. הוא כבוי עד שתבחרי להפעיל אותו, ואפשר לסגור את ההודעה בלי לשתף.";
      const mail = document.createElement("p");
      mail.className = "app2-notice-email";
      mail.append(document.createTextNode("להתחברות לחצי על \u05F4שיתוף היומן עם א\u05F4ש\u05F4 בראש המסך, והתחברי דרך האימייל "));
      const addr = document.createElement("span");
      addr.dir = "ltr";
      addr.style.unicodeBidi = "isolate";
      addr.textContent = "chaniw****th@gmail.com";
      mail.append(addr);
      const ok = document.createElement("button");
      ok.type = "button";
      ok.textContent = "הבנתי";
      ok.addEventListener("click", () => {
        try { localStorage.setItem(NOTICE_KEY, "1"); } catch {}
        box.remove();
      });
      box.append(h, p, mail, ok);
      (document.body || document.documentElement).append(box);
    };
    try {
      const proto = Storage.prototype, original = proto.setItem;
      proto.setItem = function (key, value) {
        const out = original.call(this, key, value);
        try {
          if (this === window.localStorage && typeof window.app2ReportEligibleSave === "function") window.app2ReportEligibleSave(String(key));
        } catch {}
        return out;
      };
    } catch {}
    const area = () => document.querySelector("main.hani-content") || document.querySelector(".hani-home");
    const mount = () => {
      style();
      if (notice.parentNode !== document.body) document.body.append(notice);
      if (document.getElementById("app2-open-sharing")) return;
      const anchor = area();
      if (!anchor) return;
      if (anchor.tagName === "MAIN") anchor.insertBefore(button, anchor.firstChild); else anchor.append(button);
    };
    new MutationObserver(() => { mount(); showNotice(); }).observe(document.documentElement, { childList: true, subtree: true });
    let tries = 0;
    const timer = setInterval(() => { tries += 1; mount(); showNotice(); if (tries > 150) clearInterval(timer); }, 200);
    mount();
    showNotice();
  };
  const area0 = () => document.querySelector("main.hani-content") || document.querySelector(".hani-home");
  if (area0()) start();
  let waited = 0;
  const wait = setInterval(() => { waited += 1; if (area0()) { clearInterval(wait); start(); } else if (waited > 200) clearInterval(wait); }, 100);
}
