"use strict";
let dsPopped = null;   // dagen vars stora bock redan har hoppat in
// ---------- Dailys ----------
// En sida för att bocka av: veckan överst (en ring per dag) och den valda dagens övningar under.
// Grunden är Varje dag; extra för vissa dagar (rutiner i koden) är ett tillägg man väljer själv.
// Allt ändras på ett ställe, Mina dailys (rutPage), där rutOpen är den extra grupp som är öppen.
// Laddas efter rutiner.js och före app.js.

let dlSel = null;     // dagen som visas (null = idag)
// Idag visas en övning i taget. dlFocus är den man tryckt fram; annars nästa som inte är klar.
let dlFocus = null, dlFocusKeep = false, dlShown = null;
let dlShowList = false;
let grEdit = false;   // förslag efter mål: ändra övningarna och namnet
let uxOpen = null;    // övningen som är utfälld (index) i Varje dag eller i en extra grupp

const RUT_COLORS = ["#ff8a47", "#5aa7f0", "#4cc583", "#b49cff", "#f0c04c", "#ec6a8e"];
// Varje rutin behåller sin färg även när ordningen ändras: den får första lediga färgen och sparar den
function rutColor(r) {
  if (!r.color) {
    const used = dailyRoutines().map(x => x.color).filter(Boolean);
    r.color = RUT_COLORS.find(c => !used.includes(c)) || RUT_COLORS[dailyRoutines().indexOf(r) % RUT_COLORS.length];
  }
  return r.color;
}

// Veckoschema: S.dailyWeek har en rutin per veckodag (måndag först), "" är vila (bara Varje dag)
const weekNow = () => rutMode() === "week" ? (S.dailyWeek || []).slice(0, 7).concat(Array(7).fill("")).slice(0, 7)
  : weekDates(weekStart(TODAY)).map(d => { const r = routinePlanned(d); return r ? r.id : ""; });
function saveWeek(arr) {
  const old = weekNow();
  S.dailyMode = "week"; S.dailyWeek = arr.slice(0, 7);
  // Dagar som planeras om släpper ett eget byte för dagen, så att det nya syns direkt
  weekDates(weekStart(TODAY)).forEach((d, i) => { if (d >= TODAY && old[i] !== arr[i] && S.log[d] && S.log[d].dailyRoutine) delete S.log[d].dailyRoutine; });
}
// Äldre sätt (välj själv, varannan dag) blir ett veckoschema med samma rutiner som de skulle ha gett
function uppMigrate() {
  if (dailyRoutines().length && rutMode() !== "week" && rutMode() !== "rotate") saveWeek(weekNow());
}
// "Måndag och torsdag"
const andList = arr => arr.length > 1 ? `${arr.slice(0, -1).join(", ")} och ${arr[arr.length - 1]}` : arr[0] || "";
const daysOf = r => rutMode() === "week" ? weekNow().map((id, i) => id === r.id ? WD_LONG[i] : "").filter(Boolean) : [];

// ---------- Dag ----------
// Ringen runt bocken: en bit per set, de klara gröna. Samma tunna linje som en vanlig bock.
function setRing(got, tot) {
  const r = 18, c = 2 * Math.PI * r, gap = tot > 1 ? 4 : 0, seg = c / tot - gap;
  const arcs = Array.from({ length: tot }, (_, i) => `<circle cx="20" cy="20" r="${r}" fill="none" stroke-width="2.5" stroke-linecap="round" class="${i < got ? "ok" : ""}"
    stroke-dasharray="${seg.toFixed(2)} ${(c - seg).toFixed(2)}" stroke-dashoffset="${(-(i * c / tot) - gap / 2).toFixed(2)}"/>`).join("");
  return `<svg class="dl-ring" viewBox="0 0 40 40" aria-hidden="true">${arcs}</svg>`;
}
function dlDayView() {
  const date = logDate(), ex = dailyList(date), rut = routineOn(date), a = S.supplements || [];
  const n = ex.filter(e => dailyDone(date, e.id)).length, next = ex.find(e => !dailyDone(date, e.id));
  const col = rut ? rutColor(rut) : "var(--accent-strong)", wd = weekdayOf(date);
  const when = `${date === TODAY ? "Idag · " : ""}${cap(WD_LONG[wd])} ${+date.slice(-2)}`;
  const row = e => {
    const ok = dailyDone(date, e.id), x = EX[e.id];
    // Flera set: ringen runt bocken fylls ett set i taget
    const tot = Math.max(1, +e.sets || 1), got = ok ? tot : Math.min(tot - 1, dailySetsDone(date, e.id)), part = !ok && got > 0;
    const ck = tot > 1 && !isRun(e.id) && !ok
      ? `<button class="dl-ck sets ${part ? "part" : ""}" data-dcheck="${e.id}" aria-label="${esc(x.name)}: set ${got + 1} av ${tot} klart">${setRing(got, tot)}${part ? `<b>${got}/${tot}</b>` : ""}</button>`
      : `<button class="dl-ck ${ok ? "on" : ""}" data-dcheck="${e.id}" aria-pressed="${ok}" aria-label="${esc(x.name)} klar">${icon("check", 20)}</button>`;
    return `<div class="dl-row ${ok ? "ok" : ""}">${thumb(e.id, "dl-f")}<span class="grow dl-name"><b>${esc(x.name)}</b><small>${e.sets} × ${esc(e.reps || "")}${part ? ` · ${got} av ${tot} set klara` : ""}</small></span>
      ${!ok && !isRun(e.id) ? `<button class="dl-play ${e === next ? "" : "alt"}" data-dclockstart="${e.id}" aria-label="${part ? "Fortsätt" : "Starta"} ${esc(x.name)}">${icon("play", 18)}</button>` : ""}
      ${ck}</div>`;
  };
  const pills = a.map(x => {
    const ok = !!(S.log[date] && S.log[date].dailies["supp:" + x.id]);
    return `<button class="dl-pill ${ok ? "on" : ""}" data-suppcheck="${esc(x.id)}" aria-pressed="${ok}"><span class="dl-pc">${ok ? icon("check", 14) : ""}</span>${esc(x.name)}${x.dose ? ` <small>${esc(x.dose)}</small>` : ""}</button>`;
  }).join("");
  // Allt gjort (övningar och kosttillskott): en sammanfattning i stället för listan med bockar.
  // Listan går att fälla ut för att ångra eller ändra.
  const aDone = a.filter(x => S.log[date] && S.log[date].dailies["supp:" + x.id]).length;
  const allOk = ex.length + a.length > 0 && n === ex.length && aDone === a.length;
  const head = `<div class="dl-h"><div class="grow"><span class="dl-k">${when} · ${n + aDone} av ${ex.length + a.length} klara</span></div></div>`;
  const list = `${ex.length ? dlGroups(date, ex, rut, row, "dl-rows") : ""}
    ${a.length ? `<div class="klabel dl-sec">Kosttillskott</div><div class="dl-pills">${pills}</div>` : ""}`;
  if (!ex.length && !a.length) return `<div class="dl-empty"><b>Inga dailys än</b><span class="muted small">Lägg till det du vill göra varje dag, till exempel plankan eller en promenad.</span>
      <button class="primary" data-rutpage>Lägg till dina dailys</button>
      <button class="ghost dl-sugg" data-dlsuggest>${icon("plus", 14)}Eller börja med ${esc(andList(DEFAULT_DAILY.map(id => EX[id].name.toLowerCase())))}</button></div>`;
  // Flytet: ett stort kort med övningen som står på tur, och vägen dit som små bilder under
  const every = new Set((S.daily || []).map(e => e.id)), isX = e => rut && !every.has(e.id) && rut.ex.some(x => x.id === e.id);
  const cur = ex.find(e => e.id === dlFocus && (dlFocusKeep || !dailyDone(date, e.id))) || next;
  let card = "";
  if (cur) {
    const x = EX[cur.id], ok = dailyDone(date, cur.id), tot = Math.max(1, +cur.sets || 1), got = ok ? tot : Math.min(tot - 1, dailySetsDone(date, cur.id));
    const anim = dlShown !== cur.id ? "fz-in" : ""; setTimeout(() => { dlShown = cur.id; }, 0);
    card = `<section class="fz-card ${anim} ${ok ? "done" : ""}" ${isX(cur) ? `style="--gc:${rutColor(rut)}"` : ""}>
      ${isX(cur) ? `<span class="fz-tag">Extra idag · ${esc(rut.name)}</span>` : ""}
      <button class="fz-fig" data-info="${cur.id}" aria-label="Visa ${esc(x.name)}">${figure(cur.id)}</button>
      <h2 class="fz-name">${esc(x.name)}</h2>
      <p class="fz-meta">${cur.sets} × ${esc(cur.reps || "")}${tot > 1 && !ok ? ` · set ${got + 1} av ${tot}` : ok ? " · klar" : ""}</p>
      ${tot > 1 ? `<div class="fz-sets" aria-hidden="true">${Array.from({ length: tot }, (_, i) => `<i class="${i < got ? "on" : ""}"></i>`).join("")}</div>` : ""}
      <div class="fz-acts">${ok ? `<button class="fz-btn g" data-dcheck="${cur.id}" aria-pressed="true">Ångra</button>`
        : `${!isRun(cur.id) ? `<button class="fz-btn g" data-dclockstart="${cur.id}">${icon("timer", 18)}Timer</button>` : ""}
          <button class="fz-btn p" data-dcheck="${cur.id}" aria-label="${esc(x.name)}: ${tot > 1 && got < tot - 1 ? `set ${got + 1} av ${tot} klart` : "klar"}">${tot > 1 && got < tot - 1 ? "Set klart" : "Klar"}</button>`}</div></section>`;
  } else if (ex.length) card = `<section class="fz-card fz-rest"><b>Övningarna är klara</b><span class="muted small">Kvar: kosttillskotten nedanför.</span></section>`;
  const road = ex.length ? `<div class="fz-road">${ex.map(e => { const ok = dailyDone(date, e.id);
      return `<button class="fz-th ${ok ? "ok" : ""} ${cur && e.id === cur.id ? "now" : ""} ${isX(e) ? "x" : ""}" ${isX(e) ? `style="--gc:${rutColor(rut)}"` : ""} data-dlfocus="${e.id}" aria-label="${esc(EX[e.id].name)}${ok ? ", klar" : ""}">
        <span class="fz-tf">${figure(e.id)}${ok ? `<i>${icon("check", 12)}</i>` : ""}</span><small>${esc(EX[e.id].name.split(" ")[0])}</small></button>`; }).join("")}</div>` : "";
  const supp = a.length ? `<div class="fz-supp">${a.map(x => { const ok = !!(S.log[date] && S.log[date].dailies["supp:" + x.id]);
      return `<button class="fz-sp ${ok ? "on" : ""}" data-suppcheck="${esc(x.id)}" aria-pressed="${ok}">${ok ? icon("check", 14) : ""}${esc(x.name)}${x.dose ? ` <small>${esc(x.dose)}</small>` : ""}</button>`; }).join("")}</div>` : "";
  if (allOk) {
    const st = streakOf(allDailiesDone), ws = weekStart(date);
    const greet = date !== TODAY ? "Dagen var klar" : st >= 7 ? "Grymt, en hel vecka i rad!" : st >= 3 ? "Bra jobbat, du är i farten!" : "Bra jobbat idag!";
    const week = weekDates(ws).map((d, i) => { const ok = allDailiesDone(d) && (S.supplements || []).every(x => S.log[d] && S.log[d].dailies["supp:" + x.id]);
      return `<span class="ds-d ${ok ? "ok" : ""} ${d === date ? "t" : ""} ${d > TODAY ? "f" : ""}"><i>${ok ? icon("check", 12) : ""}</i>${WD[i][0]}</span>`; }).join("");
    // Bocken hoppar in en gång per dag; en omritning (synk, sparning) ska inte få den att blinka
    const popNow = dsPopped !== date; setTimeout(() => { if (popNow) dsPopped = date; }, 0);
    return `<div class="dl-sum" role="status">
      <div class="ds-burst ${dsPopped === date ? "" : "pop"}" aria-hidden="true">${icon("check", 40)}</div>
      <h2 class="ds-h">${greet}</h2>
      <p class="ds-sub">${rut ? `${esc(rut.name)} · ` : ""}${when.replace("Idag · ", "")}</p>
      <div class="ds-stats">
        ${ex.length ? `<div><b>${ex.length}</b><span>${ex.length === 1 ? "övning" : "övningar"}</span></div>` : ""}
        ${a.length ? `<div><b>${a.length}</b><span>kosttillskott</span></div>` : ""}
        <div><b>${st}</b><span>${st === 1 ? "dag i rad" : "dagar i rad"}</span></div></div>
      <div class="ds-figs">${ex.slice(0, 6).map(e => `<span>${figure(e.id)}</span>`).join("")}</div>
      <div class="ds-week">${week}</div>
      <button class="ds-more" data-dllist aria-expanded="${dlShowList}">${dlShowList ? "Dölj" : "Visa eller ändra"} dagens dailys${icon(dlShowList ? "up" : "down", 16)}</button></div>
      ${dlShowList ? `<div class="dl-allok">${list}</div>` : ""}`;
  }
  const byt = dailyRoutines().length > 1 ? `<button class="linkbtn2 dl-byt" data-rutsheet="1">Byt extra</button>` : "";
  return `<div class="fz">${head}${card}${road}${supp}${byt ? `<div class="fz-byt">${byt}</div>` : ""}</div>`;
}

// Varje dag först, sedan dagens extra under en egen rubrik (bara när dagen har något extra)
function dlGroups(date, ex, rut, row, cls) {
  const every = new Set((S.daily || []).map(e => e.id));
  const extra = rut ? ex.filter(e => !every.has(e.id) && rut.ex.some(x => x.id === e.id)) : [];
  const base = ex.filter(e => !extra.includes(e));
  const byt = dailyRoutines().length > 1 && date === logDate() ? `<button class="linkbtn2 dl-byt" data-rutsheet="1">Byt</button>` : "";
  return `${base.length ? `<div class="${cls}">${base.map(row).join("")}</div>` : ""}
    ${extra.length ? `<div class="dl-xh"><i style="background:${rutColor(rut)}"></i><span class="grow">Extra${date === TODAY ? " idag" : ""}: ${esc(rut.name)}</span>${byt}</div><div class="${cls}">${extra.map(row).join("")}</div>` : ""}`;
}
function wkDayStat(d) {
  const ex = dailyList(d), a = S.supplements || [], L = S.log[d];
  const tot = ex.length + a.length, got = ex.filter(e => dailyDone(d, e.id)).length + a.filter(x => L && L.dailies && L.dailies["supp:" + x.id]).length;
  return { tot, got, all: tot > 0 && got === tot };
}
// Veckan överst: en ring per dag, tryck för att visa dagen
// Dagar med en extra grupp får en prick i gruppens färg under rutan
function xd(d) {
  const r = dailyRoutines().length && routineOn(d);
  return `<i class="dl-xd" ${r ? `style="background:${rutColor(r)}" title="${esc(r.name)}"` : ""}></i>`;
}
function dlStrip() {
  const sel = dlSel || TODAY, ws = weekStart(sel), cur = weekStart(TODAY);
  const days = weekDates(ws).map((d, i) => { const st = wkDayStat(d), fut = d > TODAY;
    const cls = pauseOn(d) && !st.all ? "pz" : st.all && !fut ? "ok" : st.got && !fut ? "part" : "";
    return `<button class="dl-sd ${d === sel ? "on" : ""} ${d === TODAY ? "t" : ""} ${cls}" data-dlsel="${d}" aria-pressed="${d === sel}" aria-label="${cap(dateLabel(d))}${dailyRoutines().length && routineOn(d) ? `, extra ${esc(routineOn(d).name)}` : ""}${st.tot && !fut ? `: ${st.got} av ${st.tot} klara` : ""}">
      <small>${WD[i][0]}</small><b>${cls === "ok" ? icon("check", 14) : cls === "pz" ? icon("paus", 14) : +d.slice(-2)}</b>${xd(d)}</button>`; }).join("");
  return `<div class="dl-strip"><button class="iconbtn small ghost dl-sw" data-dlweek="-7" aria-label="Veckan före">${icon("left", 16)}</button>
    <div class="dl-sdays">${days}</div>
    <button class="iconbtn small ghost dl-sw" data-dlweek="7" ${ws >= cur ? "disabled" : ""} aria-label="Veckan efter">${icon("right", 16)}</button></div>`;
}
// En annan dag än idag: samma lista, men en bock per övning (bocka av i efterhand). Kommande dagar visas bara.
function dlOtherDay(d) {
  const ex = dailyList(d), a = S.supplements || [], rut = routineOn(d), st = wkDayStat(d), fut = d > TODAY;
  const suppOk = x => !!(S.log[d] && S.log[d].dailies && S.log[d].dailies["supp:" + x.id]);
  const ck = (ok, key, name) => fut ? "" : `<button class="dl-ck ${ok ? "on" : ""}" data-wkck="${d}" data-wkid="${esc(key)}" aria-pressed="${ok}" aria-label="${esc(name)} ${dateLabel(d)}: ${ok ? "gjort" : "inte gjort"}">${icon("check", 20)}</button>`;
  const row = e => `<div class="dl-row ${dailyDone(d, e.id) ? "ok" : ""}">${thumb(e.id, "dl-f")}<span class="grow dl-name"><b>${esc(EX[e.id].name)}</b><small>${e.sets} × ${esc(e.reps || "")}</small></span>${ck(dailyDone(d, e.id), e.id, EX[e.id].name)}</div>`;
  const pills = a.map(x => fut ? `<span class="dl-pill"><span class="dl-pc"></span>${esc(x.name)}</span>`
    : `<button class="dl-pill ${suppOk(x) ? "on" : ""}" data-wkck="${d}" data-wkid="supp:${esc(x.id)}" aria-pressed="${suppOk(x)}"><span class="dl-pc">${suppOk(x) ? icon("check", 14) : ""}</span>${esc(x.name)}</button>`).join("");
  return `<div class="dl-h"><div class="grow"><span class="dl-k">${cap(dateLabel(d))} · ${fut ? "planerat" : `${st.got} av ${st.tot} klara`}</span></div>
      ${!fut && st.tot && !st.all ? `<button class="small ghost dl-all" data-wkall="${d}">${icon("check", 14)}Allt gjort</button>` : ""}</div>
    ${ex.length ? dlGroups(d, ex, rut, row, "dl-rows") : `<p class="muted small">Inga dailys den dagen.</p>`}
    ${a.length ? `<div class="klabel dl-sec">Kosttillskott</div><div class="dl-pills">${pills}</div>` : ""}`;
}

// ---------- Mina dailys ----------
// Övningarna i Varje dag eller en extra grupp: tryck för set och reps, dra i ≡ för ordningen
function uxRows(target, list, still) {
  return list.map((e, i) => {
    if (!EX[e.id]) return "";
    // Bara visning (ett förslag innan man trycker Redigera)
    if (still) return `<div class="ux"><div class="ux-r"><span class="ux-main"><span class="ux-f">${figure(e.id)}</span><span class="grow"><b>${esc(EX[e.id].name)}</b><small>${e.sets} × ${esc(e.reps || "")}</small></span></span></div></div>`;
    const open = uxOpen === i;
    return `<div class="ux ${open ? "open" : ""}" data-uxidx="${i}"><div class="ux-r">${list.length > 1 ? `<span class="ux-grip" data-uxdrag="${i}" data-t="${target}" aria-label="Dra för att flytta ${esc(EX[e.id].name)}">${icon("list", 18)}</span>` : ""}
        <button class="ux-main" data-uxopen="${i}" aria-expanded="${open}"><span class="ux-f">${figure(e.id)}</span><span class="grow"><b>${esc(EX[e.id].name)}</b><small>${e.sets} × ${esc(e.reps || "")}</small></span></button>
        <button class="ux-x" data-xdel="${target}" data-idx="${i}" aria-label="Ta bort ${esc(EX[e.id].name)}">${icon("close", 16)}</button></div>
      ${open ? `<div class="ux-ed"><div class="ux-st"><span>Set</span><span class="ux-stp"><button data-uxsets="-1" data-t="${target}" data-idx="${i}" aria-label="Färre set">${icon("minus", 16)}</button><b>${e.sets}</b><button data-uxsets="1" data-t="${target}" data-idx="${i}" aria-label="Fler set">${icon("plus", 16)}</button></span></div>
        <div class="ux-st"><span>Reps eller tid</span><input type="text" inputmode="numeric" value="${esc(e.reps || "")}" data-ed="${i}" data-t="${target}" data-f="reps" aria-label="Reps"></div>
        <div class="ux-acts"><button data-swap="${target}" data-idx="${i}">Byt övning</button></div></div>` : ""}</div>`;
  }).join("");
}
// Dagarna för en extra grupp i ord: "Måndag och torsdag"
function extraDays(r) {
  if (rutMode() === "rotate") return "I tur och ordning";
  const d = daysOf(r);
  return d.length === 7 ? "Alla dagar" : d.length ? cap(andList(d)) : "Inga dagar valda";
}
function uppView() {
  if (typeof goalPick !== "undefined" && goalPick) return goalView();
  if (rutOpen) return uppDetail();
  const L = dailyRoutines(), every = S.daily || (S.daily = []), a = S.supplements || [];
  const rot = rutMode() === "rotate", today = routineOn(TODAY), tom = routinePlanned(shift(TODAY, 1));
  const addExtra = `<button class="up-new2" data-rutnew>${icon("plus", 16)}Lägg till en grupp till</button>`;
  const exText = r => esc(r.ex.length ? r.ex.filter(e => EX[e.id]).map(e => EX[e.id].name).join(", ") : "inga övningar än");
  // Fasta veckodagar: dagarna i ord. I tur och ordning: namnet, och dra i ≡ för ordningen.
  const extras = rot
    ? `<div class="rutlist">${L.map((r, i) => `<div class="rutrow up-xr" data-rutidx="${i}">${L.length > 1 ? `<span class="rutgrip" data-rutdrag="${i}" aria-label="Dra för att flytta ${esc(r.name)}">${icon("list", 18)}</span>` : ""}
        <button class="up-xc" data-rutopen="${esc(r.id)}"><span class="up-xt"><i style="background:${rutColor(r)}"></i><b class="grow">${i + 1}. ${esc(r.name)}</b>${r === today ? `<span class="up-now">Idag</span>` : r === tom ? `<span class="up-now n">I morgon</span>` : ""}${icon("right", 16)}</span>
        <small>${exText(r)}</small></button></div>`).join("")}</div>`
    : L.map(r => `<button class="up-xc" data-rutopen="${esc(r.id)}"><span class="up-xt"><i style="background:${rutColor(r)}"></i><b class="grow">${esc(r.name)}</b><span class="up-xd ${daysOf(r).length ? "" : "none"}">${esc(extraDays(r))}</span>${icon("right", 16)}</span>
      <small>${exText(r)}</small></button>`).join("");
  // Tre steg uppifrån och ner: 1 Varje dag (övningar och kosttillskott), 2 Extra (grupper vissa dagar eller i tur och ordning),
  // 3 Hela veckan: det man faktiskt gör varje dag, Varje dag plus dagens extra.
  const sec = (n, title, sub) => `<div class="ud-sec"><span class="ud-n">${n}</span><span class="grow"><b>${title}</b><small>${sub}</small></span></div>`;
  const dates = weekDates(weekStart(TODAY)), nEvery = every.length;
  const weekView = `<section class="ud-week" aria-label="Hela veckan">${dates.map((d, i) => { const r = routinePlanned(d);
      return `<${r ? `button data-rutopen="${esc(r.id)}"` : "div"} class="ud-wr ${d === TODAY ? "t" : ""}"><span class="ud-wd">${WD[i].slice(0, 3)}</span>
        <span class="grow ud-wc">${nEvery ? `<span class="ud-chip">Varje dag · ${nEvery}</span>` : ""}${r ? `<span class="ud-chip x" style="--rc:${rutColor(r)}"><i></i>${esc(r.name)} · ${r.ex.length}</span>` : ""}${!nEvery && !r ? `<span class="muted small">Vilodag</span>` : ""}</span>
        ${r ? icon("right", 14) : ""}</${r ? "button" : "div"}>`; }).join("")}</section>`;
  const savedDays = (S.dailyWeek || []).some(Boolean);
  const mode = `<div class="seg two up-mode2" role="radiogroup" aria-label="Hur dina extra läggs upp">
      <button role="radio" data-uppmode="week" class="${rot ? "" : "on"}" aria-checked="${!rot}">Vissa veckodagar</button>
      <button role="radio" data-uppmode="rotate" class="${rot ? "on" : ""}" aria-checked="${rot}">Turas om</button></div>
    <p class="muted small up-note">${rot ? `En grupp om dagen i den här ordningen, sedan börjar den om.${L.length > 1 ? " Dra i ≡ för att ändra ordningen." : ""}${savedDays ? " Dina veckodagar används inte nu, men finns kvar om du byter tillbaka." : ""}`
      : "Varje grupp har sina veckodagar, samma varje vecka."}</p>`;
  return `<div class="dlx up"><button class="backbtn" data-rutback>${icon("left", 18)}Dailys</button><h1>Mina dailys</h1>
    ${sec(1, "Varje dag", "Visas varje dag.")}
    <section class="up-card"><div class="uxlist">${uxRows("daily", every)}</div>
      <button class="up-addx" data-openpick="daily">${icon("plus", 16)}Lägg till övning</button></section>
    <div class="klabel up-kl2">Kosttillskott, också varje dag</div>
    <section class="up-card">${a.map((x, i) => supplementEditing === i ? "" : `<div class="up-sr"><button class="grow up-srb" data-suppedit="${i}"><b>${esc(x.name)}</b>${x.dose ? ` <small>${esc(x.dose)}</small>` : ""}</button>
        <button class="ux-x" data-suppdel="${i}" aria-label="Ta bort ${esc(x.name)}">${icon("close", 16)}</button></div>`).join("")}
      ${supplementEditing === null ? `<button class="up-addx" data-suppadd>${icon("plus", 16)}Lägg till</button>` : supplementForm()}</section>
    ${sec(2, "Extra", "Visas bara de dagar du väljer, utöver Varje dag.")}
    ${L.length ? `${mode}${extras}${addExtra}
      <button class="up-goal2" data-goallist>${icon("idea", 18)}<span class="grow"><b>Färdiga förslag efter mål</b><small>Mage, ländrygg, höfter, hållning …</small></span>${icon("right", 18)}</button>`
    : `<section class="up-opt"><p class="muted small">Valfritt. Vill du göra fler övningar vissa dagar? Hur vill du lägga upp dem?</p>
        <button class="up-q" data-rutnew="week"><b>Vissa veckodagar</b><small>Till exempel mage på måndag och torsdag</small>${icon("right", 16)}</button>
        <button class="up-q" data-rutnew="rotate"><b>Turas om</b><small>En grupp om dagen, i ordning, sedan börjar den om</small>${icon("right", 16)}</button>
        <button class="linkbtn2 up-golink" data-goallist>Eller välj ett färdigt förslag efter mål</button></section>`}
    ${sec(3, "Hela veckan", "Så här ser dina dailys ut den här veckan.")}
    ${weekView}</div>`;
}

// Turordning: när gruppen kommer nästa gång ("idag", "i morgon", "på onsdag")
function nextTurn(r) {
  const when = i => i === 0 ? "idag" : i === 1 ? "i morgon" : `på ${WD_LONG[weekdayOf(shift(TODAY, i))]}`;
  // Ett utkast hamnar sist i ordningen: räkna från dagens grupp
  if (r === rutDraft) { const L = dailyRoutines(), t = L.indexOf(routineOn(TODAY)), n = L.length; return t < 0 ? when(0) : when(((n - t) % (n + 1) + n + 1) % (n + 1)); }
  for (let i = 0; i < 14; i++) { const d = shift(TODAY, i); if (routinePlanned(d) === r) return i === 0 ? "idag" : i === 1 ? "i morgon" : `på ${WD_LONG[weekdayOf(d)]}`; }
  return "";
}
// En extra grupp: vilka dagar, och övningarna
function uppDetail() {
  const r = routineById(rutOpen);
  if (!r) { rutOpen = null; return uppView(); }
  const target = "rut:" + r.id, days = daysOf(r), rot = rutMode() === "rotate", wk = weekNow();
  // Ett förslag efter mål: samma sida, med bakgrund och källor, och Lägg till i stället för Spara
  const g = r === rutDraft && r.goal && typeof GOAL_ROUTINES !== "undefined" ? GOAL_ROUTINES.find(x => x.id === r.goal) : null;
  const still = g && !grEdit;   // förslaget visas lugnt tills man trycker Redigera
  const delText = rutDelArm === r.id ? "Tryck igen för att ta bort" : "Ta bort";
  const chips = weekDates(weekStart(TODAY)).map((d, i) => { const on = wk[i] === r.id;
    return `<button class="up-dc ${on ? "on" : ""}" style="--rc:${rutColor(r)}" data-plset="${i}" data-plid="${esc(r.id)}" aria-pressed="${on}" aria-label="${cap(WD_LONG[i])}">${WD[i].slice(0, 2)}</button>`; }).join("");
  return `<div class="dlx up"><button class="backbtn" data-rutback>${icon("left", 18)}${g ? "Mål" : "Mina dailys"}</button>
    ${g ? `<span class="klabel">Förslag efter mål</span>` : ""}
    <div class="up-dh">${still ? `<h1>${esc(r.name)}</h1>` : `<input class="up-name" data-rutname="${esc(r.id)}" maxlength="40" value="${esc(r.name)}" placeholder="Namn, till exempel Mage" aria-label="Namn">`}
      ${r === rutDraft ? "" : `<button class="up-more" data-rutmenu="${esc(r.id)}" aria-label="Fler val">⋯</button>`}</div>
    ${rutMenu === r.id ? `<div class="rutmenu"><button class="small" data-rutcopy="${esc(r.id)}">Kopiera</button>
      <button class="small ${rutDelArm === r.id ? "dangerbtn" : ""}" data-rutdel="${esc(r.id)}">${delText}</button></div>` : ""}
    ${g ? goalInfo(g, r.ex) : ""}
    <div class="klabel up-kl">${rot ? "När?" : "Vilka dagar?"}</div>
    ${rot ? `<p class="up-pos"><b>Nummer ${r === rutDraft ? dailyRoutines().length + 1 : dailyRoutines().indexOf(r) + 1} av ${dailyRoutines().length + (r === rutDraft ? 1 : 0)}</b> i turordningen${nextTurn(r) ? ` · nästa gång ${nextTurn(r)}` : ""}</p>
      <p class="muted small up-note">Grupperna turas om, en om dagen. Ordningen ändrar du i Mina dailys.</p>`
      : `<div class="up-rd" role="group" aria-label="Dagar">${chips}</div>
    <p class="muted small up-note">${days.length ? `Görs ${days.length === 7 ? "alla dagar" : `på ${andList(days.map(x => x + "ar"))}`}, utöver Varje dag.` : "Tryck på dagarna då du vill göra de här övningarna."}</p>`}
    <div class="up-kh"><span class="klabel up-kl">Övningar</span>${g ? `<button class="small ghost up-edit" data-gredit aria-pressed="${!still}">${still ? `${icon("edit", 14)}Redigera` : "Klar"}</button>` : ""}</div>
    <section class="up-card"><div class="uxlist">${uxRows(target, r.ex, still) || `<div class="muted small up-none">Inga övningar än.</div>`}</div>
      ${still ? "" : `<button class="up-addx" data-openpick="${target}">${icon("plus", 16)}Lägg till övning</button>`}</section>
    ${g ? goalFoot(g) : ""}
    <button class="primary wide bigbtn up-save" data-rutsave>${r === rutDraft && r.goal ? "Lägg till" : "Spara"}</button></div>`;
}

function dailysPage() {
  const sel = dlSel && dlSel !== TODAY ? dlSel : null, any = hasDailies() || (S.supplements || []).length;
  return `<div class="dlx"><h1>Dailys</h1>${any ? dlStrip() : ""}${any && !sel ? pauseCard("dl") : ""}${sel ? dlOtherDay(sel) : dlDayView()}
    ${any ? `<button class="ghost wide dl-mine" data-rutpage>${icon("edit", 16)}Ändra mina dailys</button>` : ""}
    ${rutinSheet()}</div>`;
}

document.addEventListener("click", ev => {
  const t = ev.target.closest && ev.target.closest("[data-dllist],[data-dlfocus],[data-gredit],[data-dlweek],[data-dlsel],[data-wkck],[data-wkall],[data-plset],[data-uppmode],[data-uxopen],[data-uxsets]");
  if (!t) return;
  const ds = t.dataset;
  ev.stopImmediatePropagation();
  if (ds.dllist !== undefined) dlShowList = !dlShowList;
  else if (ds.dlfocus) { dlFocus = ds.dlfocus; dlFocusKeep = true; }
  else if (ds.gredit !== undefined) { grEdit = !grEdit; uxOpen = null; }
  else if (ds.dlsel) dlSel = ds.dlsel === TODAY ? null : ds.dlsel;
  else if (ds.dlweek) { const n = shift(dlSel || TODAY, +ds.dlweek); dlSel = n >= TODAY ? null : n; }
  else if (ds.wkck) {
    // Bocka av eller ångra en dag i efterhand; dagen minns vilken extra grupp den hade
    const L = day(ds.wkck), id = ds.wkid, r = routineOn(ds.wkck);
    if (r && !L.dailyRoutine && dailyRoutines().length) L.dailyRoutine = r.id;
    L.dailies[id] = id.startsWith("supp:") ? !L.dailies[id] : !dailyDone(ds.wkck, id);
    save();
  }
  else if (ds.wkall) {
    const d = ds.wkall, L = day(d), r = routineOn(d);
    if (r && !L.dailyRoutine && dailyRoutines().length) L.dailyRoutine = r.id;
    for (const e of dailyList(d)) if (!dailyDone(d, e.id)) L.dailies[e.id] = true;
    for (const x of S.supplements || []) L.dailies["supp:" + x.id] = true;
    save(); toast(`${cap(dateLabel(d))}: allt gjort`);
  }
  else if (ds.plset !== undefined) { const w = weekNow(), i = +ds.plset; w[i] = w[i] === ds.plid ? "" : ds.plid; saveWeek(w); save(); }
  else if (ds.uppmode === "week") {
    if (rutMode() !== "week") { if ((S.dailyWeek || []).some(Boolean)) S.dailyMode = "week"; else saveWeek(weekNow()); save(); }
  }
  else if (ds.uppmode === "rotate") {
    // Turordningen räknas från dagens grupp
    const cur = routineOn(TODAY) || dailyRoutines()[0];
    S.dailyMode = "rotate"; if (cur) S.dailyAnchor = { date: TODAY, id: cur.id }; save();
  }
  else if (ds.uxopen !== undefined) uxOpen = uxOpen === +ds.uxopen ? null : +ds.uxopen;
  else if (ds.uxsets) { const e = exList(ds.t)[+ds.idx]; e.sets = Math.max(1, Math.min(10, (+e.sets || 1) + +ds.uxsets)); save(); }
  render();
}, true);

// En bock i kortet: när övningen blir klar glider nästa in
document.addEventListener("click", ev => { if (ev.target.closest && ev.target.closest(".fz-card [data-dcheck]")) dlFocusKeep = false; }, true);
document.addEventListener("click", ev => { if (ev.target.closest && ev.target.closest("[data-tab],[data-dlsel],[data-dlweek]")) { dlFocus = null; dlFocusKeep = false; } }, true);

// Dra i ≡ för att ändra ordningen på övningarna; de andra raderna glider undan
(() => {
  let drag = null;
  document.addEventListener("pointerdown", ev => {
    const h = ev.target.closest && ev.target.closest("[data-uxdrag]");
    if (!h) return;
    const rows = [...document.querySelectorAll(".uxlist .ux")], from = +h.dataset.uxdrag, el = rows[from];
    if (!el) return;
    drag = { from, to: from, y0: ev.clientY, rows, el, t: h.dataset.t, tops: rows.map(r => r.getBoundingClientRect()), id: ev.pointerId };
    el.classList.add("dragging");
    h.setPointerCapture && h.setPointerCapture(ev.pointerId);
    ev.preventDefault();
  });
  document.addEventListener("pointermove", ev => {
    if (!drag || ev.pointerId !== drag.id) return;
    const dy = ev.clientY - drag.y0, { from, rows, tops } = drag, h = tops[from].height + 8;
    drag.el.style.transform = `translateY(${dy}px)`;
    const mid = tops[from].top + tops[from].height / 2 + dy;
    let to = from;
    tops.forEach((r, i) => { if (i < from && mid < r.top + r.height / 2) to = Math.min(to, i); if (i > from && mid > r.top + r.height / 2) to = Math.max(to, i); });
    drag.to = to;
    rows.forEach((r, i) => { if (i === from) return; r.style.transform = i >= to && i < from ? `translateY(${h}px)` : i <= to && i > from ? `translateY(${-h}px)` : ""; });
  });
  const end = ev => {
    if (!drag || ev.pointerId !== drag.id) return;
    const { from, to, rows, t } = drag; drag = null;
    rows.forEach(r => { r.style.transform = ""; r.classList.remove("dragging"); });
    if (to === from) return;
    const L = exList(t); L.splice(to, 0, L.splice(from, 1)[0]); uxOpen = null;
    save(); render();
  };
  document.addEventListener("pointerup", end);
  document.addEventListener("pointercancel", end);
})();

// Nya användare börjar utan dailys; förslaget läggs till med ett tryck
document.addEventListener("click", ev => {
  const t = ev.target.closest && ev.target.closest("[data-dlsuggest]");
  if (!t) return;
  ev.stopImmediatePropagation();
  S.daily = DEFAULT_DAILY.map(exEntry); save(); render();
}, true);
