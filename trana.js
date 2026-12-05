"use strict";
// ---------- Träna ----------
// Allt om passen på ett ställe: dagens pass, alla pass i upplägget som rutor, annan träning och dailys.
// Ett tryck på ett pass öppnar Passet (övningarna). Där startas passet och där ändras övningarna.
// Laddas före app.js; funktionerna anropas först när appen ritas.

let passOpen = false;   // Passet visas i stället för översikten
let editSnap = null;    // passets övningar när Ändra öppnades, för Avbryt
let exSheet = null;     // index för övningen vars blad är öppet när man ändrar
let ordna = false;      // pilar för att flytta övningarna
let trSheet = null;
let tplDelArm = null;
let editFromList = false;   // ändringen startades från listan på Träna
// Efter Spara eller Avbryt: tillbaka dit man kom ifrån
function leaveEdit() { if (editFromList) { passOpen = false; chosenDay = null; } editFromList = false; }   // mallen som väntar på andra trycket för att tas bort
let trSel = null;       // passet vars övningar visas under rutorna på Träna (annars det som står på tur)     // "dailys" när dailys är öppet ovanpå Träna

// Set och reps utskrivet: "4 set · 6–8 reps", "3 set · 10 per ben", "3 set · 45 s"
function repsText(ex) {
  return repsText0(ex) + (ex.last === "drop" ? " · dropset" : ex.last === "amrap" ? " · max reps" : "");
}
function repsText0(ex) {
  const r = String(ex.reps || "").trim().replace(/(\d)\s*-\s*(\d)/g, "$1–$2");
  if (!r) return `${ex.sets} set`;
  if (isTimed(ex.id)) return `${ex.sets} set · ${r.replace(/\s*sek(under)?\b/, " s").replace(/\s*\/\s*/, " per ")}`;
  if (/[a-zåäö]/i.test(r)) return `${ex.sets} set · ${r.replace(/\s*\/\s*/, " per ")}`;
  return `${ex.sets} set · ${r} reps`;
}
// Ett set som "52,5 kg · 8 reps", "12 reps" eller "10 reps +10 kg"
function fmtSet2(b, id) {
  if (!b) return "–";
  const r = `${b.reps} ${repUnit(id)}`;
  if (!b.kg) return r;
  return EX[id].bw ? `${r} +${fmtNum(b.kg)} kg` : `${fmtNum(b.kg)} kg · ${r}`;
}

// Dagens pass: det man redan loggat idag, annars det som står på tur. En vilodag med fasta dagar visar nästa pass.
function todaysPass() {
  const active = focus && dayById(focus.dayId);
  if (active) return { d: active, w: workoutOn(TODAY, active.id), rest: false, active: true };
  const todays = workoutsOn(TODAY);
  if (todays.length) { const d = dayById(todays[todays.length - 1].dayId); if (d) return { d, w: workoutOn(TODAY, d.id), rest: false }; }
  if (S.plan.free) { const d = freeDay(); return { d, w: workoutOn(TODAY, d.id), rest: false, free: true }; }
  if (isFixed() && !scheduledDay(TODAY)) { const nx = nextScheduled(TODAY); return { d: nx.day, w: null, rest: true, next: nx.date }; }
  const d = suggestedDay();
  return { d, w: workoutOn(TODAY, d.id), rest: false };
}
// Senaste faktiska träningsdagen denna vecka, även när den avviker från schemat.
const completedPassDate = d => weekDates(weekStart(TODAY)).reverse().find(x => x <= TODAY && (workoutOn(x, d.id) || {}).done);
function passLabel(t) {
  if (t.w && t.w.done) return "Genomfört idag";
  if (t.active || (t.w && Object.values(t.w.sets).some(a => a.some(x => x && x.ok)))) return "Pågående pass";
  return isFixed() && !t.rest ? "Dagens pass" : "Nästa pass";
}
const passMuscles = d => d.type === "custom" || !TYPES[d.type] ? "Dina egna övningar" : TYPES[d.type].muscles.replace(/, ([^,]*)$/, " & $1");

function ring(pct, size = 64, cls = "") {
  const r = 20, c = 2 * Math.PI * r, p = Math.max(0, Math.min(1, pct));
  return `<svg class="hring ${cls}" width="${size}" height="${size}" viewBox="0 0 48 48" aria-hidden="true"><circle class="hring-bg" cx="24" cy="24" r="${r}"/>
    ${p ? `<circle class="hring-fg" cx="24" cy="24" r="${r}" stroke-dasharray="${(c * p).toFixed(1)} ${c.toFixed(1)}" transform="rotate(-90 24 24)"/>` : ""}</svg>`;
}

function traningView() {
  if (S.plan.free) return freeTrainView();
  const t = todaysPass(), d = t.d, w = t.w, done = w && w.done, started = !done && (t.active || (w && Object.values(w.sets).some(a => a.some(x => x && x.ok))));
  const passes = weekSummary(weekStart(TODAY)).passes, n = S.plan.days.length;
  const dayCard = `<section class="card daypass" aria-label="${passLabel(t)}">
      <div class="row between"><span class="klabel accent">${t.rest ? `Vilodag · nästa ${WD_LONG[weekdayOf(t.next)]}` : passLabel(t)}</span>
        <button class="linkbtn2" data-seepass="${d.id}">Se övningar${icon("right", 14)}</button></div>
      <div><h2 class="passname">${esc(d.name)}</h2><div class="muted">${esc(passMuscles(d))} · ${d.ex.length} ${d.ex.length === 1 ? "övning" : "övningar"}</div></div>
      ${done ? `<div class="row between"><span class="passok">${icon("check", 16)}Genomfört idag</span><button class="small" data-seepass="${d.id}">Öppna passet</button></div>`
        : d.ex.length ? `<button class="primary wide bigbtn" data-focusstart="${d.id}">${icon("play", 18)}${started ? "Fortsätt" : t.rest ? "Kör ändå:" : "Starta"} ${esc(d.name)}</button>`
        : `<button class="wide" data-seepass="${d.id}">Lägg till övningar</button>`}</section>`;
  const status = (p, i) => {
    const completed = completedPassDate(p);
    if (completed) return `<span class="pst ok">${completed === TODAY ? "Genomfört idag" : `Genomfört · ${WD_LONG[weekdayOf(completed)]}`}</span>`;
    if (p === d && started) return `<span class="pst accent">Pågående</span>`;
    if (isFixed() && S.plan.weekdays[i] === weekdayOf(TODAY)) return `<span class="pst accent">Idag</span>`;
    if (!isFixed() && p === d) return `<span class="pst accent">På tur</span>`;
    return `<span class="pst">${isFixed() ? cap(WD_LONG[S.plan.weekdays[i]]) : `Pass ${i + 1}`}</span>`;
  };
  // Veckans pass som kort: grön bock när det är gjort, orange ram på det som står på tur
  const cols = n <= 3 ? n : n === 4 ? 2 : 3;
  const selId = (S.plan.days.find(p => p.id === trSel) || d).id;
  const tiles = `<div class="wkcards tsel" role="tablist" aria-label="Veckans pass">${S.plan.days.map((p, i) => {
    const ok = !!completedPassDate(p), next = p === d && !t.rest && !ok;
    const c = completedPassDate(p), st = ok ? `<span class="pst ok">${n > 3 ? "Klar" : c === TODAY ? "Klar idag" : `Klar · ${WD[weekdayOf(c)].toLowerCase()}`}</span>` : status(p, i);
    return `<button class="wkcard ${ok ? "ok" : next ? "next" : ""} ${p.id === selId ? "sel" : ""}" data-trsel="${p.id}" aria-pressed="${p.id === selId}" aria-label="${esc(p.name)}"><span class="wkst"><span class="wkdot">${ok ? icon("check", 10) : ""}</span>${st}</span><b>${esc(p.name)}</b></button>`;
  }).join("")}</div>`;
  // Veckans pass som en lista med alla övningar: hela veckans träning syns på en gång,
  // och ett tryck på ett pass öppnar det (där det startas). Det stora startkortet finns på Hem.
  const mins = p => { const sets = p.ex.reduce((a, e) => a + (+e.sets || 0), 0); return sets ? `~${Math.max(5, Math.round(sets * 2.5 / 5) * 5)} min` : ""; };
  // Kompakt lista: varje pass på en rad med status, namn och övningarna som löptext,
  // så att hela veckan syns i en vy. Ett tryck öppnar passet.
  // Varje pass: tryck på raden för att se passet, och lika tydliga knappar för att starta och ändra det
  // Det valda passet: övningarna med set × reps, och lika tydliga knappar för att starta och ändra
  const sel = S.plan.days.find(p => p.id === selId) || d, si = S.plan.days.indexOf(sel);
  // Varje övning visar läget i dagens pass: klar (grön bock), påbörjad (ring och antal set) och superset (A1, A2 och en linje som håller ihop dem)
  const exLine = (p, e, k) => { const g = ssGroup(p, k), w = workoutOn(logDate(), p.id);
    const nOk = ((w && w.sets[e.id]) || []).filter(z => z && z.ok).length, done = !!w && exDone(w, e), started = !done && nOk > 0;
    const tag = g ? `<i class="sstag">${String.fromCharCode(65 + ssIndex(p, g[0]))}${k - g[0] + 1}</i>` : "";
    const num = done && !g ? icon("check", 12) : tag || k + 1;
    const reps = esc(String(e.reps || "").replace(/(\d)\s*-\s*(\d)/g, "$1–$2"));
    const ring = started ? ` style="--p:${Math.round(100 * Math.min(1, nOk / Math.max(1, +e.sets || 1)))}%"` : "";
    const cls = [done ? "done" : "", started ? "started" : "", g ? "ss" : "", g && k === g[0] ? "ss-first" : "", g && k === g[1] ? "ss-last" : ""].filter(Boolean).join(" ");
    const pl = typeof placeLine === "function" && p === d && !done ? placeLine(p, e, k) : null;
    const nm = pl ? `${esc(pl.name)}${pl.note ? `<span class="pl-tag" title="${esc(pl.note)}">idag</span>` : ""}${pl.nofit ? `<small class="pl-nofit">Går kanske inte här · <button class="linkbtn2" data-plswapnow="${e.id}" data-plday="${p.id}">Byt</button> · <button class="linkbtn2" data-plskip="${e.id}" data-plday="${p.id}">Hoppa över idag</button></small>` : ""}`
      : esc(EX[e.id] ? EX[e.id].name : e.id);
    return `<li class="${cls}"><span class="tp-n"${ring}>${num}</span><span class="grow">${nm}</span>
      <span class="tp-sr">${started ? `<b>${nOk}</b>/` : ""}${e.sets} × ${reps}</span></li>`; };
  const sOk = !!completedPassDate(sel), sNext = sel === d && !t.rest && !sOk, sGoing = sel === d && started;
  const sets = sel.ex.reduce((a, e) => a + (+e.sets || 0), 0);
  const list = isActDay(sel) ? actPassCard(sel, sOk ? `<span class="pst ok">${icon("check", 12)}Klar</span>` : actRunning(sel) ? `<span class="pst accent">Pågår</span>` : status(sel, si), sOk, sNext) : `<section class="tpass ${sOk ? "ok" : sNext ? "next" : ""}" aria-label="${esc(sel.name)}">
      <span class="row between tp-top">${sOk ? `<span class="pst ok">${icon("check", 12)}Klar</span>` : status(sel, si)}</span>
      <button class="tp-namebtn" data-pick="${sel.id}"><span class="tp-name">${esc(sel.name)}</span><span class="muted small tp-mus">${esc(passMuscles(sel))}${sets ? ` · ~${Math.max(5, Math.round(sets * 2.5 / 5) * 5)} min` : ""}</span></button>
      ${sel === d && !sOk && !sGoing && !isActDay(sel) && sel.ex.length > 2 && usedPasses() ? shortBar(sel, workoutOn(logDate(), sel.id)) : ""}
      ${sel.ex.length ? `<ol class="tp-ex">${sel.ex.map((e, k) => exLine(sel, e, k)).join("")}</ol>` : `<span class="muted small">Inga övningar än</span>`}
      <div class="tp-acts">${sel.ex.length ? `<button class="${sOk ? "" : "primary"} grow" data-focusstart="${sel.id}">${icon("play", 16)}${sGoing ? "Fortsätt" : sOk ? "Kör igen" : "Starta"} ${esc(sel === d && !sGoing && !sOk && typeof placePass === "function" && placePass(curPlace()) ? placePass(curPlace()).name : sel.name)}</button>` : ""}
        <button class="${sel.ex.length ? "" : "primary grow"}" data-editpass="${sel.id}">${icon("edit", 16)}${sel.ex.length ? "Ändra" : "Lägg till övningar"}</button></div>
      ${completedPassDate(sel) === TODAY ? `<button class="linkbtn2 tp-fix" data-trfix="${sel.id}">${icon("edit", 14)}Korrigera dagens pass</button>` : ""}</section>`;
  const acts = actsOn(TODAY);
  const row = (ic, title, sub, attrs, end = "right") => `<button class="h3-row" ${attrs}><span class="h3-ic">${icon(ic, 18)}</span><span class="grow"><b>${title}</b><small>${sub}</small></span>${icon(end, 18)}</button>`;
  const tile = (ic, title, attrs, sub = "") => `<button class="tr-tile" ${attrs}>${icon(ic, 18)}<span class="grow"><span>${title}</span>${sub ? `<small>${sub}</small>` : ""}</span></button>`;
  return `<div class="muted small toplabel">Vecka ${weekNo(TODAY)} · ${passGoal(passes)}</div><h1>Träna</h1>
    ${tiles}
    ${list}
    ${acts.length ? `<div class="klabel h3-sec">Utanför schemat idag</div>
    <section class="h3-list">${acts.map((a, i) => row("aktivitet", esc(a.name), esc([actLine(a), `${actKcal(a)} kcal`, actCounts(a) ? "+1 pass" : ""].filter(Boolean).join(" · ")), `data-actedit="${i}" data-actdate="${TODAY}"`, "edit")).join("")}</section>` : ""}
    <div class="klabel h3-sec">Mer</div>
    <section class="tr-more">
      ${tile("aktivitet", "Annan träning", `data-actnew="" data-actdate="${TODAY}"`, "Padel, löpning …")}
      ${tile("search", "Övningar", "data-exlib", "Sök och läs")}
      ${tile("upplagg", "Schema", 'data-tab="upplagg"', esc(S.plan.free ? "Inget schema" : PROGRAMS[S.plan.program || "ppl"].name))}
      ${tile("trana", "Egna pass", 'data-trsheet="tpls"', tpls().length ? esc(tpls().map(p => p.name).join(", ")) : "Jobbet, hemma, resan")}
    </section>
    ${trSheet === "dailys" ? dailysSheet() : trSheet === "tpls" ? tplSheet() : ""}`;
}

document.addEventListener("click", ev => {
  const e = ev.target.closest && ev.target.closest("[data-editpass]");
  if (!e) return;
  ev.stopImmediatePropagation();
  chosenDay = e.dataset.editpass; passOpen = true; editing = true; startEdit(dayById(chosenDay));
  editFromList = true;   // Spara och Avbryt leder tillbaka till listan på Träna, inte till passets sida
  window.scrollTo(0, 0); render();
}, true);
document.addEventListener("click", ev => {
  const b = ev.target.closest && ev.target.closest("[data-trsel]");
  if (!b) return;
  ev.stopImmediatePropagation(); trSel = b.dataset.trsel; render();
}, true);

// Övningsbiblioteket (muskelsok.js) är öppet när man bläddrar från Träna
let exLib = null;
document.addEventListener("click", ev => {
  const b = ev.target.closest && ev.target.closest("[data-exlibclose]");
  if (!b) return;
  exLib = null;
  render();
});

// Ångra ett genomfört pass: ta bort det ur dagens logg (två tryck, så att det inte sker av misstag)
let undoArm = null;
document.addEventListener("click", ev => {
  const t = ev.target.closest && ev.target.closest("[data-passundo],[data-passreopen]");
  if (!t) return;
  ev.stopImmediatePropagation();
  const id = t.dataset.passundo || t.dataset.passreopen, d = dayById(id), date = (passDone && passDone.date) || logDate();
  const L = S.log[date], w = L && L.workouts.filter(x => x.dayId === id).pop();
  if (t.dataset.passreopen) {
    // Från Pass klart: passet blir inte klart, och man kommer tillbaka till det
    if (w) w.done = false;
    shareWorkout(d, date, false);
    passDone = null; tab = "pass"; chosenDay = id; passOpen = true;
  } else if (undoArm !== id) { undoArm = id; render(); return; }
  else {
    if (L) L.workouts = L.workouts.filter(x => x.dayId !== id);
    shareWorkout(d, date, false);
    undoArm = null;
    toast(`${d.name} borttaget från ${date === TODAY ? "idag" : dateLabel(date)}`);
  }
  save(); render(); window.scrollTo(0, 0);
});

// Sparade passmallar: tryck på en mall för att se och ändra den, eller starta direkt
// Korrigera dagens pass: en sida med alla övningar och set (pastLog), där ändringar sparas direkt
let fixPass = null;
function fixView(d) {
  const w = workoutOn(logDate(), d.id);
  if (!w) { fixPass = null; return traningView(); }
  return `<button class="backbtn" data-fixdone>${icon("left", 18)}Träna</button>
    <h1>Korrigera ${esc(d.name)}</h1>
    <p class="muted small fixsub">Idag. Ändra vikt eller reps, eller bocka av set. Ändringarna sparas direkt.</p>
    ${pastLog(d, w, true)}
    <button class="primary wide bigbtn fixdone" data-fixdone>Klar</button>`;
}
let tplNew = null;   // { name, gear, place } medan ett eget pass skapas
let tplPlaceOpen = null;   // det egna pass vars platsval är utfällt
// Ett eget pass kan höra till en plats: då körs det i stället för dagens pass när man väljer platsen i Anpassa.
// Kopplingen sparas på platsen (place.pass) men ställs in här, på ett ställe.
const tplPlace = id => typeof places === "function" ? places().find(p => p.pass === id) : null;
function setTplPlace(id, placeId) {
  for (const p of places()) if (p.pass === id) delete p.pass;
  const p = placeId && placeById(placeId);
  if (p) p.pass = id;
}
const tplPlaceChips = (sel, attr) => `<div class="pl-pass">${[["", "Ingen särskild"], ...places().map(p => [p.id, p.name])].map(([id, n]) =>
  `<button class="${(sel || "") === id ? "on" : ""}" ${attr}="${id}">${esc(n)}</button>`).join("")}</div>`;
function tplSheet() {
  const L = tpls();
  const form = tplNew ? `<section class="card tplnew"><label class="field">Namn<input id="tplnewname" maxlength="30" value="${esc(tplNew.name)}" placeholder="Till exempel Jobbets gym"></label>
      <div class="klabel up-kl">Var kör du det?</div>${tplPlaceChips(tplNew.place, "data-tplnewplace")}
      <div class="muted small">Väljer du en plats körs passet när du tränar där.</div>
      <div class="row sheetbtns"><button class="grow" data-tplnewcancel>Avbryt</button><button class="grow primary" data-tplcreate>Skapa och välj övningar</button></div></section>`
    : `<button class="primary wide" data-tplnew>${icon("plus", 16)}Skapa eget pass</button>`;
  return `<div class="overlay" data-trsheet=""><div class="sheet tplsheet" role="dialog" aria-label="Egna pass">
    <div class="row between"><div><span class="klabel">Utanför schemat</span><h2 class="sheeth">Egna pass</h2></div>
      <button class="small ghost iconbtn" data-trsheet="" aria-label="Stäng">${icon("close", 18)}</button></div>
    <p class="muted small tpl-lead">Pass utanför schemat, till exempel för jobbets gym eller hemma. Koppla passet till en plats, så körs det när du tränar där.</p>
    ${L.length ? `<section class="h3-list">${L.map(p => { const pl = tplPlace(p.id); return `<div class="tplitem"><div class="h3-row tplrow"><button class="grow tplopen" data-tplopen="${p.id}"><b>${esc(p.name)}</b>
        <small>${GEAR_SETS[p.gearSet] ? `${GEAR_SETS[p.gearSet][0]} · ` : ""}${p.ex.length} ${p.ex.length === 1 ? "övning" : "övningar"}${p.ex.length ? ` · ${esc(p.ex.slice(0, 3).map(e => EX[e.id] ? EX[e.id].name : e.id).join(", "))}${p.ex.length > 3 ? " …" : ""}` : ""}</small></button>
      ${p.ex.length ? `<button class="small primary" data-focusstart="${p.id}" aria-label="Starta ${esc(p.name)}">${icon("play", 14)}Starta</button>` : ""}</div>
      <button class="tpl-place ${pl ? "on" : ""}" data-tplplace="${p.id}" aria-expanded="${tplPlaceOpen === p.id}">${icon(pl ? (pl.ic || "hem") : "hem", 14)}${pl ? `Körs på ${esc(pl.name)}` : "Ingen plats · koppla till en plats"}${icon(tplPlaceOpen === p.id ? "up" : "down", 14)}</button>
      ${tplPlaceOpen === p.id ? tplPlaceChips(pl && pl.id, `data-tplsetplace="${p.id}" data-pl`) : ""}</div>`; }).join("")}</section>` : ""}
    ${form}
    <div class="muted small">Du kan också spara ett avslutat pass som eget pass.</div></div></div>`;
}
document.addEventListener("click", ev => {
  const t = ev.target.closest && ev.target.closest("[data-tplnew],[data-tplnewcancel],[data-tplcreate],[data-tplnewplace],[data-tplplace],[data-tplsetplace]");
  if (!t) return;
  ev.stopImmediatePropagation();
  const ds = t.dataset, f = document.getElementById("tplnewname");
  if (tplNew && f) tplNew.name = f.value;
  if (ds.tplnewplace !== undefined) tplNew.place = ds.tplnewplace || null;
  else if (ds.tplplace !== undefined) tplPlaceOpen = tplPlaceOpen === ds.tplplace ? null : ds.tplplace;
  else if (ds.tplsetplace !== undefined) { setTplPlace(ds.tplsetplace, ds.pl); tplPlaceOpen = null; save(); }
  else if (ds.tplnew !== undefined) tplNew = { name: "", place: null };
  else if (ds.tplnewcancel !== undefined) tplNew = null;
  else if (ds.tplcreate !== undefined) {
    const name = (tplNew.name || "").trim().slice(0, 30) || `Eget pass ${tpls().length + 1}`, id = "tpl-" + Date.now().toString(36);
    tpls().push({ id, type: "full", name, named: true, own: true, ex: [] });
    if (tplNew.place) setTplPlace(id, tplNew.place);
    tplNew = null; trSheet = null; save();
    openLibrary({ kind: "workout", target: id, compose: true }); render(); return;
  }
  render();
  if (ds.tplnew !== undefined) { const n = document.getElementById("tplnewname"); if (n) n.focus(); }
}, true);
function dailysSheet() {
  const dl = dailyList(logDate()), n = dl.length, done = dl.filter(e => dailyDone(logDate(), e.id)).length;
  return `<div class="overlay" data-trsheet=""><div class="sheet dsheet" role="dialog" aria-label="Dailys">
    <div class="row between"><div><span class="klabel">Varje dag</span><h2 class="sheeth">Dailys</h2></div>${n ? `<span class="muted">${done} av ${n} idag</span>` : ""}</div>
    ${dailiesCard(true)}
    ${dailyEditing ? "" : `<div class="row sheetbtns">${n ? `<button class="grow" data-dedit>Ändra dailys</button>` : ""}<button class="grow primary" data-trsheet="">Klar</button></div>`}</div></div>`;
}

// Kort med musklerna i passet: gubben fram och bak och en förklaring av det som saknas
function muscleSummary(d) {
  if (!TYPES[d.type] || !targetsOf(d.type).length) return "";
  const status = muscleStatus(d.type, d.ex), allOk = status.every(s => s.state === "ok");
  const word = { ok: "", part: ", bara delvis", miss: " saknas" };
  return `<section class="card mcard msum" aria-label="Muskler i passet"><div class="mtop">
      <div class="mfigs">${muscleFigureReal(status, "Framsida")}${muscleFigureReal(status, "Baksida")}</div>
      <div class="mlist"><div class="klabel">Muskler</div>
        ${status.map(s => `<div class="mrow"><span class="mdot ${s.state}" aria-hidden="true"><svg viewBox="0 0 24 24">${STATE_ICON[s.state]}</svg></span><span class="grow"><b class="${s.state === "ok" ? "" : "mdet " + s.state}">${s.label}${word[s.state]}</b></span></div>`).join("")}
        <div class="mrec small ${allOk ? "ok" : ""}">${muscleAdvice(d.type, status)}</div></div></div></section>`;
}

// Ett genomfört pass: tid, set, total vikt och antal PB i stället för muskelkortet
function doneSummary(d, w) {
  const all = d.ex.flatMap(x => ((w.sets[x.id]) || []).filter(s => s && s.ok && hasData(s)).map(s => ({ s, x })));
  const vol = all.reduce((a, { s, x }) => a + (EX[x.id].bw || isTimed(x.id) ? 0 : (+s.kg || 0) * (+s.reps || 0)), 0);
  const min = w.start && w.end ? Math.max(1, Math.round((w.end - w.start) / 60000)) : null;
  const pbs = d.ex.filter(x => { const ok = ((w.sets[x.id]) || []).filter(s => s && s.ok && hasData(s)), b = ok.length && bestBefore(x.id, weekStart(logDate())); return b && betterSet(topSet(ok), b); }).length;
  const tile = (v, l) => `<div><b>${v}</b><span>${l}</span></div>`;
  return `<section class="card donesum"><div class="donesum-head">${icon("check", 18)}<b>Passet är klart</b></div>
    <div class="rstats ${min ? "four" : "three"}">${min ? tile(min, "min") : ""}${tile(all.length, "set")}${tile(vol ? Math.round(vol).toLocaleString("sv-SE") : "–", "kg totalt")}${tile(pbs, pbs === 1 ? "PB" : "PB")}</div></section>`;
}
function passetView(d) {
  const w = workoutOn(logDate(), d.id), i = S.plan.days.indexOf(d);
  const done = d.ex.filter(x => exDone(w, x)).length, logged = w && Object.values(w.sets).some(a => a.some(hasData));
  const sets = d.ex.reduce((a, x) => a + (+x.sets || 0), 0);
  const tpl = isTpl(d), when = tpl ? "Eget pass" : isFixed() ? cap(WD_LONG[S.plan.weekdays[i]]) : `Pass ${i + 1} av ${S.plan.days.length}`;
  const bottom = !d.ex.length ? ""
    : w && w.done ? `<div class="card done-card"><b>${icon("check", 16)}Bra jobbat, passet är sparat!</b>
        <div class="muted small">Det räknas in i veckans pass och jämförelsen med förra veckan.</div>
        <div class="row" style="margin-top:8px;gap:8px"><button class="small" data-finish="${d.id}">Öppna igen</button>
          <button class="small ghost dangertext" data-passundo="${d.id}">${undoArm === d.id ? "Tryck igen för att ta bort" : "Ta bort passet"}</button></div></div>`
    : logged ? `<button class="primary wide bigbtn" data-focusstart="${d.id}">${icon("play", 18)}Fortsätt ${esc(d.name)}</button>
        <button class="wide" data-finish="${d.id}">Spara passet · ${done} av ${d.ex.length} klara</button>
        <div class="muted small finish-note">Passet räknas även om du inte hunnit alla övningar.</div>`
    : `<button class="primary wide bigbtn stickcta" data-focusstart="${d.id}">${icon("play", 18)}Starta ${esc(d.name)}</button>`;
  return `<div class="row between pvtop"><button class="backbtn" data-passback>${icon("left", 18)}Träna</button>
      <button class="pillbtn" data-edit>${icon("edit", 16)}Ändra</button></div>
    <div class="klabel accent">${when}</div>
    <h1 class="passname big">${esc(d.name)}</h1>
    <div class="muted pvsub">${esc(passMuscles(d))} · ${d.ex.length} ${d.ex.length === 1 ? "övning" : "övningar"}${sets ? ` · ${sets} set · ~${Math.max(5, Math.round(sets * 2.5 / 5) * 5)} min` : ""}</div>
    ${w && w.done ? doneSummary(d, w) : muscleSummary(d)}
    ${d.ex.length ? `<div class="klabel sechead">${w && w.done ? "Det här gjorde du" : "Övningar"}</div>${passOverview(d, w)}`
      : `<div class="card empty"><b>Passet har inga övningar än.</b><button class="primary wide" style="margin-top:12px" data-edit>Lägg till övningar</button></div>`}
    ${bottom}${w && !w.end ? `<button class="ghost wide dangertext" data-passcancel="${d.id}">Avbryt passet utan att spara</button>` : ''}
    ${tpl && !(w && !w.end) ? `<button class="ghost wide dangertext" data-tpldel="${d.id}">${tplDelArm === d.id ? "Tryck igen för att ta bort mallen" : "Ta bort mallen"}</button>` : ""}`;
}

// Ändra övningar: kroppen med musklerna överst, sedan övningarna. Ett tryck öppnar övningens blad.
function startEdit(d) {
  editSnap = d ? { id: d.id, ex: JSON.stringify(d.ex), name: d.name, named: d.named } : null;
  exSheet = null; ordna = false;
}
function editView(d) {
  const list = d.ex;
  const rows = list.map((e, i) => {
    const g = ssGroup(d, i), first = g && i === g[0], last = g && i === g[1];
    const sub = `${repsText(e)}${warmCount(e) ? ` · <span class="warmtag">+${warmCount(e)} uppvärmning</span>` : ""}`;
    const body = `<span class="grow"><b>${esc(EX[e.id].name)}</b><span class="muted small">${sub}</span></span>`;
    // Pilarna för att flytta finns alltid; ett tryck på övningen öppnar dess blad
    const row = `<div class="erow ${g ? "ss" : ""}"><button class="eopen" data-exsheet="${i}" aria-label="Ändra ${esc(EX[e.id].name)}">${body}</button>
        <button class="iconbtn small ghost" data-mv="-1" data-t="${d.id}" data-idx="${i}" ${i ? "" : "disabled"} aria-label="Flytta ${esc(EX[e.id].name)} upp">${icon("up", 18)}</button>
        <button class="iconbtn small ghost" data-mv="1" data-t="${d.id}" data-idx="${i}" ${i < list.length - 1 ? "" : "disabled"} aria-label="Flytta ${esc(EX[e.id].name)} ned">${icon("down", 18)}</button></div>`;
    return `${first ? `<div class="ssgroup"><div class="klabel sscap">${icon("swap", 13)}Superset</div>` : ""}${row}${last ? "</div>" : ""}`;
  }).join("");
  return `<div class="row between pvtop"><button class="backbtn" data-editcancel>Avbryt</button><span class="klabel accent">${esc(d.name)}</span><span class="pvspace"></span></div>
    <h1>Ändra övningar</h1>
    ${d.type === "custom" ? `<label class="field namefield">Namn på passet<input value="${esc(d.name)}" data-passname="${d.id}" placeholder="T.ex. Bröst & triceps"></label>` : ""}
    ${muscleCard(d.id, d.type, d.ex)}
    <div class="row between sechead"><span class="klabel">${list.length} ${list.length === 1 ? "övning" : "övningar"} · tryck för att ändra, pilarna flyttar</span></div>
    ${list.length ? `<div class="card elist">${rows}</div>` : ""}
    <button class="addbtn" data-openpick="${d.id}">${icon("plus", 18)}Lägg till övning</button>
    <button class="primary wide bigbtn stickcta" data-edit>Spara</button>`;
}

function exSheetView(d) {
  const i = exSheet, e = d.ex[i], g = e.ss;
  const step = (f, label, val, min, max, sub = "", warm = false) => `<div class="exset"><span class="grow col"><span>${label}</span>${sub ? `<span class="muted small">${sub}</span>` : ""}</span>
    <button class="stp" data-exstep="${f}" data-dir="-1" ${+val <= min ? "disabled" : ""} aria-label="${label}: färre">${icon("minus", 20)}</button>
    <span class="exval ${warm ? "warm" : ""}">${val}</span>
    <button class="stp" data-exstep="${f}" data-dir="1" ${+val >= max ? "disabled" : ""} aria-label="${label}: fler">${icon("plus", 20)}</button></div>`;
  const next = d.ex[i + 1];
  return `<div class="overlay" data-exsheetclose><div class="sheet exsheet" role="dialog" aria-label="${esc(EX[e.id].name)}">
    <div class="row exhead">${thumb(e.id, "dt")}<div class="grow"><b class="exname">${esc(EX[e.id].name)}</b>${muscleLine(e.id)}</div></div>
    ${step("sets", "Set", e.sets, 1, 10)}
    <div class="exset"><span class="grow">${isTimed(e.id) ? "Sekunder per set" : "Reps per set"}</span>
      <button class="stp" data-exstep="reps" data-dir="-1" aria-label="Färre reps">${icon("minus", 20)}</button>
      <input class="exval exreps" type="text" inputmode="numeric" value="${esc(String(e.reps).replace(/(\d)\s*-\s*(\d)/g, "$1–$2"))}" data-ed="${i}" data-t="${d.id}" data-f="reps" aria-label="Reps per set">
      <button class="stp" data-exstep="reps" data-dir="1" aria-label="Fler reps">${icon("plus", 20)}</button></div>
    ${isTimed(e.id) || EX[e.id].cat === "stretch" || EX[e.id].cat === "cardio" ? "" : `<div class="exset"><span class="grow col"><span>${EX[e.id].bw ? "Extra vikt" : "Vikt"}</span><span class="muted small">${+e.kg ? "Startvikt i passet" : "Tomt: förslag från förra gången"}</span></span>
      <button class="stp" data-exstep="kg" data-dir="-1" ${+e.kg ? "" : "disabled"} aria-label="Lägre vikt">${icon("minus", 20)}</button>
      <label class="exval exkg"><input type="text" inputmode="decimal" value="${+e.kg ? fmtNum(+e.kg) : ""}" placeholder="–" data-exkg aria-label="Vikt i kg"><small>kg</small></label>
      <button class="stp" data-exstep="kg" data-dir="1" aria-label="Högre vikt">${icon("plus", 20)}</button></div>`}
    ${step("warm", "Uppvärmning", warmCount(e), 0, 5, "Lättare set före", true)}
    ${isTimed(e.id) || EX[e.id].cat === "stretch" || EX[e.id].cat === "cardio" ? "" : `<div class="exset"><span class="grow col"><span>Sista setet</span><span class="muted small">${e.last === "drop" ? "Sänk vikten och kör direkt igen" : e.last === "amrap" ? "Så många reps du klarar" : "Som de andra"}</span></span>
      <div class="tseg lastseg" role="radiogroup" aria-label="Sista setet">${[["", "Vanligt"], ["drop", "Dropset"], ["amrap", "Max"]].map(([k, n]) =>
        `<button role="radio" data-exlast="${k}" class="${(e.last || "") === k ? "on" : ""}" aria-checked="${(e.last || "") === k}">${n}</button>`).join("")}</div></div>`}
    ${next ? `<div class="exset"><span class="grow col"><span>Superset med nästa</span><span class="muted small">${esc(EX[next.id].name)}, växelvis utan vila</span></span>
      <button class="swbtn ${g ? "on" : ""}" role="switch" aria-checked="${!!g}" data-ss="${d.id}" data-idx="${i}" aria-label="Superset med ${esc(EX[next.id].name)}"></button></div>` : ""}
    <div class="col exbtns">
      <button class="wide" data-swap="${d.id}" data-idx="${i}">${icon("swap", 18)}Byt övning</button>
      <button class="ghost wide dangertext" data-xdel="${d.id}" data-idx="${i}">Ta bort ur passet</button>
      <button class="wide lightbtn" data-exsheetclose>Klar</button></div></div></div>`;
}
// Vikten kan också skrivas in; tomt eller 0 betyder förslaget från förra gången
document.addEventListener("change", ev => {
  if (ev.target.dataset.exkg === undefined) return;
  const d = currentPassDay(), e = d && d.ex[exSheet];
  if (!e) return;
  const v = Math.min(500, Math.max(0, +String(ev.target.value).replace(",", ".") || 0));
  if (v > 0) e.kg = Math.round(v * 100) / 100; else delete e.kg;
  save(); render();
});
// Reps stegas med alla tal i texten: "6–8" blir "7–9", "45 s" blir "50 s"
function stepReps(r, dir, id) {
  const s = /\d/.test(String(r || "")) ? String(r) : "10";
  return s.replace(/\d+/g, n => String(Math.max(1, +n + dir * (isTimed(id) ? 5 : 1))));
}

document.addEventListener("click", ev => {
  const t = ev.target.closest("[data-fixdone],[data-seepass],[data-passback],[data-editcancel],[data-exsheet],[data-exsheetclose],[data-exstep],[data-exlast],[data-ordna],[data-trsheet],[data-tplopen],[data-tpldel],[data-trfix]");
  if (!t || t.disabled) return;
  if (t.classList.contains("overlay") && ev.target !== t) return;   // klick inne i fönstret
  const ds = t.dataset;
  if (ds.seepass !== undefined) { tab = "pass"; chosenDay = ds.seepass || currentPassDay().id; passOpen = true; editing = false; window.scrollTo(0, 0); }
  else if (ds.passback !== undefined) { passOpen = false; chosenDay = null; window.scrollTo(0, 0); }
  else if (ds.editcancel !== undefined) {
    const d = editSnap && dayById(editSnap.id);
    if (d) { d.ex = JSON.parse(editSnap.ex); d.name = editSnap.name; if (editSnap.named) d.named = true; else delete d.named; }
    editing = false; editSnap = null; exSheet = null; ordna = false; leaveEdit();
  }
  else if (ds.exsheet !== undefined) exSheet = +ds.exsheet;
  else if (ds.exsheetclose !== undefined) exSheet = null;
  else if (ds.exstep) {
    const d = currentPassDay(), e = d && d.ex[exSheet];
    if (!e) return;
    const dir = +ds.dir;
    if (ds.exstep === "sets") e.sets = Math.max(1, Math.min(10, e.sets + dir));
    else if (ds.exstep === "warm") { const n = Math.max(0, Math.min(5, warmCount(e) + dir)); if (n) e.warm = n; else delete e.warm; }
    else if (ds.exstep === "reps") e.reps = stepReps(e.reps, dir, e.id);
    else if (ds.exstep === "kg") {
      // Börjar från förslaget (förra gången) så att första trycket hamnar nära rätt vikt
      const st = stepFor(e.id, "kg"), base = +e.kg || +(setHint({ ...e, kg: 0 }, 0) || {}).kg || 0;
      const v = Math.max(0, Math.round(((+e.kg ? base + dir * st : base + (dir > 0 ? st : 0))) * 100) / 100);
      if (v > 0) e.kg = v; else delete e.kg;
    }
  }
  else if (ds.exlast !== undefined) { const d = currentPassDay(), e = d && d.ex[exSheet]; if (e) { if (ds.exlast) e.last = ds.exlast; else delete e.last; } }
  else if (ds.ordna !== undefined) ordna = !ordna;
  else if (ds.trsheet !== undefined) { trSheet = ds.trsheet || null; dailyEditing = false; }
  else if (ds.trfix) {
    // Rätta ett avslutat pass på en enda sida: alla set på en gång. Passet förblir sparat medan man ändrar.
    fixPass = ds.trfix; chosenDay = ds.trfix; window.scrollTo(0, 0);
  }
  else if (ds.fixdone !== undefined) { fixPass = null; passOpen = false; toast("Passet är uppdaterat"); window.scrollTo(0, 0); }
  else if (ds.tplopen) { trSheet = null; chosenDay = ds.tplopen; passOpen = true; window.scrollTo(0, 0); }
  else if (ds.tpldel) {
    // Två tryck: första ber om bekräftelse. Loggade pass från mallen ligger kvar i historiken.
    if (tplDelArm !== ds.tpldel) { tplDelArm = ds.tpldel; render(); return; }
    const p = dayById(ds.tpldel);
    S.tpls = tpls().filter(x => x.id !== ds.tpldel); tplDelArm = null;
    passOpen = false; chosenDay = null; toast(`${p ? p.name : "Mallen"} är borttagen`);
  }
  save();
  render();
});
