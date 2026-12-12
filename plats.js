"use strict";
// ---------- Platser ----------
// Var man tränar idag: Gym, Jobbet, Hemma med hantlar, Utan vikter … Platsen väljs bredvid Kort pass och minns till
// nästa gång. En plats har utrustning ("alla" eller en lista) och kan ha ett eget pass som körs där i stället.
// Med begränsad utrustning byts dagens övningar som inte går mot närmaste övning för samma muskler, bara idag:
// bytena sparas som w.pswap och läggs tillbaka av undoPlan (kortpass.js) när passet sparas, och senast nästa dag.
// Platserna ställs in på ett ställe: Träna → Platser. Laddas efter kortpass.js och passhjalp.js, före app.js.

const PLACE_GEAR = [["bar", "Skivstång"], ["db", "Hantlar"], ["kb", "Kettlebell"], ["machine", "Maskiner"], ["cable", "Kabel"], ["bw", "Kroppsvikt"]];
const PLACE_DEFAULT = [
  { id: "gym", name: "Gym", gear: "alla", ic: "trana" },
  { id: "hemma", name: "Hemma med hantlar", gear: ["db", "kb", "bw"], ic: "hem" },
  { id: "bw", name: "Utan vikter", gear: ["bw"], ic: "aktivitet" },
];
let placeOpen = null;     // dagens pass vars platsark är öppet
let placeAsk = null;      // plats som saknar utrustning och frågas om i arket
let placesPage = false;   // Träna → Platser
let placeEdit = null;     // platsen som redigeras (id eller "ny")
let placeDraft = null;
let startOpen = false;    // arket öppnades av Starta: tid, plats eller eget pass väljs innan passet börjar
let startPick = null;     // valt eget pass i startarket
let startDirect = false;  // startknappen i arket: passet startas som det valts

const places = () => S.places || (S.places = JSON.parse(JSON.stringify(PLACE_DEFAULT)));
const placeById = id => places().find(p => p.id === id);
const curPlace = () => placeById(S.place) || places()[0];
const placePass = p => p && p.pass && typeof tpls === "function" ? tpls().find(t => t.id === p.pass) : null;
const placeAll = p => !p || p.gear === "alla";
const placeFits = (id, p) => placeAll(p) || !Array.isArray(p.gear) || p.gear.includes(gearOf(id) || "bw");

// Svåra kroppsviktsövningar väljs bara om inget annat passar
const PLACE_HARD = new Set(["pistol", "nordic", "stx_nordic_eccentric", "l_sit", "dragon_flag", "muscle_up", "handstand_pushups", "front_lever"]);
const placeWord = id => fold(EX[id].name).split(/\s+/)[0];
// Musklerna en övning tränar, för att hitta en ersättare
const placeMuscles = id => MUSKLER.map(m => m[0]).filter(k => trainsMuscle(id, k));
function placeReplacement(id, p, taken) {
  const want = placeMuscles(id);
  if (!want.length) return null;
  let best = null, bestScore = 0;
  for (const c of Object.keys(EX)) {
    const e = EX[c];
    if (taken.has(c) || e.cat === "stretch" || e.cat === "cardio" || !placeFits(c, p)) continue;
    const got = placeMuscles(c), both = want.filter(k => got.includes(k)).length;
    if (!both) continue;
    const rank = typeof phRank === "function" && phRank()[c] != null ? 1 : 0;
    const score = both * 10 - (got.length - both) * 2 + (e.cat === EX[id].cat ? 6 : 0) + rank * 4 + (ISOLATION.has(c) === ISOLATION.has(id) ? 2 : 0)
      + (fold(e.name).split(/\s+/).includes(placeWord(id)) ? 8 : 0) - (PLACE_HARD.has(c) ? 25 : 0);
    if (score > bestScore) { best = c; bestScore = score; }
  }
  return best;
}
// Vad som byts i passet på en plats: [{ i, from, to }] där to är null när inget passar
function placeSwaps(d, p) {
  if (placeAll(p) || !d || !d.ex) return [];
  const taken = new Set(d.ex.map(e => e.id)), out = [];
  d.ex.forEach((e, i) => {
    if (!EX[e.id] || placeFits(e.id, p)) return;
    const to = placeReplacement(e.id, p, taken);
    if (to) taken.add(to);
    out.push({ i, from: e.id, to });
  });
  return out;
}
// Byter dagens övningar för platsen. Anropas av planDay efter att tidigare anpassningar tagits bort.
function applyPlaceSwaps(d, w) {
  const p = w && w.place && placeById(w.place);
  delete w.pnofit;
  if (!p || placeAll(p) || placePass(p)) return;
  for (const s of placeSwaps(d, p)) {
    const orig = d.ex[s.i];
    if (!s.to) { (w.pnofit = w.pnofit || []).push(orig.id); continue; }
    const e = Object.assign({}, orig, { id: s.to, reps: EX[s.to].reps });
    d.ex[s.i] = e;
    (w.pswap = w.pswap || []).push({ id: s.to, orig: Object.assign({}, orig) });
  }
}
// Välj plats för dagens pass: sparas till nästa gång och anpassar passet direkt
function choosePlace(d, id) {
  S.place = id;
  const w = workoutOn(logDate(), d.id);
  const p = placeById(id);
  if (w || !placeAll(p)) { const ww = workoutFor(d); ww.place = placeAll(p) || placePass(p) ? null : id; planDay(d, !!ww.short); }
  save();
}
// Före start: en ihågkommen plats anpassar dagens pass, och en plats med eget pass startar det i stället.
// Bara för passet som är på tur idag (inte egna pass eller äldre dagar).
function placeBeforeStart(id) {
  const direct = startDirect, d = dayById(id), p = curPlace();
  startDirect = false;   // startarket: passet som valdes där startas, platsen anpassar det fortfarande
  if (!d || !S.plan.days.includes(d) || editDate) return id;
  const t = placePass(p);
  if (t) return direct ? id : t.id;
  const w = workoutOn(logDate(), d.id);
  if (!placeAll(p) && !(w && w.place === p.id) && !(w && Object.keys(w.sets || {}).length)) {
    const ww = workoutFor(d); ww.place = p.id; planDay(d, !!ww.short);
  }
  return id;
}
// Hur dagens pass ser ut på platsen, innan den har valts in: { övnings-id: ersättare eller null }
function placePreview(d) {
  const p = curPlace(), w = workoutOn(logDate(), d.id);
  if (placeAll(p) || placePass(p) || (w && w.place === p.id)) return {};
  return Object.fromEntries(placeSwaps(d, p).map(s => [s.from, s.to]));
}

// Knappen bredvid Kort pass
function placeChip(d) {
  const p = curPlace(), t = placePass(p);
  return `<button class="pl-chip pl-where" data-plopen="${d.id}" aria-label="Plats: ${esc(p.name)}. Byt plats">${icon(p.ic || "hem", 14)}${esc(p.name)}${icon("down", 14)}</button>
    ${t ? `<span class="muted small pl-note">Här körs ${esc(t.name)} i stället.</span>` : ""}`;
}
// Raden i passlistan: bytt idag, ersättare i förhandsvisning, eller går kanske inte här
function placeLine(d, e, k) {
  const w = workoutOn(logDate(), d.id), sw = w && (w.pswap || []).find(s => s.id === e.id && w.place);
  if (sw) return { name: EX[e.id].name, note: `i stället för ${EX[sw.orig.id] ? EX[sw.orig.id].name : sw.orig.id}` };
  if (w && (w.pnofit || []).includes(e.id)) return { name: EX[e.id].name, nofit: true };
  const pv = placePreview(d);
  if (e.id in pv) return pv[e.id] ? { name: EX[pv[e.id]].name, note: `i stället för ${EX[e.id].name}` } : { name: EX[e.id].name, nofit: true };
  return null;
}

// Raden under Starta på Hem: var passet körs, och ett tryck byter plats
// Dagens anpassning i en rad: plats, byten och kort pass. Ett tryck öppnar Anpassa dagens pass.
function adjustSummary(d) {
  const p = curPlace(), t = placePass(p), w = workoutOn(logDate(), d.id), short = !!(w && w.short);
  const n = placeAll(p) || t ? 0 : Object.keys(placePreview(d)).length || ((w || {}).pswap || []).length;
  return [esc(p.name), t ? `kör ${esc(t.name)}` : n ? `${n} byts` : "", short ? "kort" : ""].filter(Boolean).join(" · ");
}
const adjustLine = (d, cls = "") => `<button class="h3-place ${cls}" data-plopen="${d.id}">${icon(curPlace().ic || "hem", 14)}<span>${adjustSummary(d)}</span><span class="h3-place-byt">Anpassa</span></button>`;
function placeHomeLine(d) {
  const w = workoutOn(logDate(), d.id);
  return "";   // tid och plats väljs när passet startas
}
function placeSheet() {
  const d = placeOpen && dayById(placeOpen);
  if (!d) return "";
  const cur = curPlace();
  const sub = p => {
    const t = placePass(p);
    if (t) return `Kör ditt pass ${esc(t.name)} i stället`;
    if (!Array.isArray(p.gear) && p.gear !== "alla") return "Inte inställd · välj vad som finns här";
    if (placeAll(p)) return `${esc(d.name)} som i schemat`;
    const n = placeSwaps(d, p).length;
    return n ? `${esc(d.name)} anpassat · ${n} ${n === 1 ? "övning byts" : "övningar byts"}` : `${esc(d.name)} går som det är`;
  };
  const ask = placeAsk && placeById(placeAsk);
  const w = workoutOn(logDate(), d.id), short = !!(w && w.short), sets = d.ex.reduce((a, e) => { const o = ((w && w.psets) || []).find(s => s.id === e.id); return a + (+(o ? o.sets : e.sets) || 0); }, 0)
    + ((w && w.premoved) || []).reduce((a, r) => a + (+r.entry.sets || 0), 0);
  const opt = (on, attrs, title, sub) => `<button class="pl-opt ${on ? "on" : ""}" ${attrs} aria-pressed="${on}"><span class="grow"><b>${title}</b><small>${sub}</small></span>${on ? icon("check", 18) : ""}</button>`;
  const own = startOpen && typeof tpls === "function" ? tpls().filter(t => !t.hjalp && t.ex.length) : [], pick = startPick && dayById(startPick);
  const placeList = ask ? `<div class="pl-ask"><b>Vad finns på ${esc(ask.name)}?</b>${placeGearChips(placeDraft && placeDraft.gear, "data-plaskgear")}
      <button class="primary wide" data-plaskdone>Klar</button></div>`
    : places().map(p => `<button class="pl-opt ${p.id === cur.id ? "on" : ""}" data-plpick="${p.id}" aria-pressed="${p.id === cur.id}">
      <span class="pl-ic">${icon(p.ic || "hem", 20)}</span><span class="grow"><b>${esc(p.name)}</b><small>${sub(p)}</small></span>${p.id === cur.id ? icon("check", 18) : ""}</button>`).join("")
      + `<button class="linkbtn2 pl-edit" data-plpage>Ändra platser</button>`;
  const time = `<div class="klabel up-kl">Tid</div>
    <div class="pl-two">${opt(!short, 'data-pshortset="0"', "Hela passet", sets ? `~${Math.max(5, Math.round(sets * 2.5 / 5) * 5)} min` : "Som i schemat")}${opt(short, 'data-pshortset="1"', "Kort pass", "Basövningarna, två set")}</div>`;
  // Startarket: vilket pass (dagens eller ett eget), och för dagens pass tid och plats
  const body = !startOpen ? `${ask ? "" : time + `<div class="klabel up-kl">Plats</div>`}${placeList}`
    : `${own.length && !ask ? `<div class="klabel up-kl">Pass</div>${opt(!pick, 'data-stpick=""', esc(d.name), "Dagens pass i schemat")}
        ${own.map(t => opt(startPick === t.id, `data-stpick="${t.id}"`, esc(t.name), `Eget pass · ${t.ex.length} ${t.ex.length === 1 ? "övning" : "övningar"}`)).join("")}` : ""}
      ${pick ? "" : `${ask ? "" : time + `<div class="klabel up-kl">Var tränar du?</div>`}${placeList}`}
      ${ask ? "" : `${own.length ? "" : `<p class="muted small st-hint">Tränar du ibland på ett annat gym, till exempel på jobbet? Gör ett eget pass under Träna → Egna pass, så kan du välja det här.</p>`}
      <button class="primary wide bigbtn st-go" data-focusstart="${pick ? pick.id : d.id}" data-go>${icon("play", 18)}Starta ${esc(pick ? pick.name : d.name)}</button>`}`;
  return `<div class="overlay" data-plclose><div class="sheet plsheet ${startOpen ? "stsheet" : ""}" role="dialog" aria-label="${startOpen ? "Starta passet" : "Anpassa dagens pass"}">
    <div class="row between"><h2>${startOpen ? "Starta" : "Anpassa"} ${esc(pick ? pick.name : d.name)}</h2><button class="small ghost iconbtn" data-plclose aria-label="Stäng">${icon("close", 18)}</button></div>
    ${body}</div></div>`;
}
const placeGearChips = (sel, attr) => `<div class="pl-gearpick">${PLACE_GEAR.map(([k, n]) => {
  const on = Array.isArray(sel) && sel.includes(k);
  return `<button class="${on ? "on" : ""}" ${attr}="${k}" aria-pressed="${on}">${n}</button>`; }).join("")}</div>`;

// Träna → Platser: lista och redigering
function placesView() {
  if (placeEdit) {
    const p = placeDraft, all = p.gear === "alla";
    return `<div class="plv"><button class="backbtn" data-plback>${icon("left", 18)}Platser</button>
      <input class="up-name" data-plname maxlength="30" value="${esc(p.name)}" placeholder="Namn, till exempel Jobbet" aria-label="Namn">
      <div class="klabel up-kl">Vad finns här?</div>
      <button class="pl-opt ${all ? "on" : ""}" data-plall><span class="grow"><b>Allt</b><small>Passet körs som i schemat</small></span>${all ? icon("check", 18) : ""}</button>
      ${placeGearChips(all ? [] : p.gear, "data-plgear")}
      <button class="primary wide bigbtn" data-plsave>Spara</button>
      ${placeEdit !== "ny" && places().length > 1 ? `<button class="ghost wide dangertext" data-pldel>Ta bort platsen</button>` : ""}</div>`;
  }
  return `<div class="plv"><button class="backbtn" data-plback>${icon("left", 18)}Träna</button><h1>Platser</h1>
    <p class="muted pl-intro">Var du tränar och vad som finns där. Du väljer plats när du startar ett pass.</p>
    ${places().map(p => { const t = placePass(p);
      return `<button class="card pl-card" data-pledit="${p.id}"><span class="pl-ic">${icon(p.ic || "hem", 20)}</span><span class="grow"><b>${esc(p.name)}</b>
        <small class="muted">${t ? `Kör: ${esc(t.name)}` : placeAll(p) ? "Allt" : "Byter övningar som inte går"}</small>
        ${placeAll(p) ? "" : `<span class="pl-gear">${(p.gear || []).map(g => `<span>${(PLACE_GEAR.find(x => x[0] === g) || [, g])[1]}</span>`).join("")}</span>`}</span>${icon("right", 18)}</button>`; }).join("")}
    <button class="up-new2" data-pledit="ny">${icon("plus", 16)}Ny plats</button></div>`;
}

document.addEventListener("click", ev => {
  const t = ev.target.closest && ev.target.closest("[data-plopen],[data-plclose],[data-plpick],[data-plaskgear],[data-plaskdone],[data-plpage],[data-plback],[data-pledit],[data-plall],[data-plgear],[data-plpass],[data-plsave],[data-pldel],[data-plskip],[data-plswapnow]");
  if (!t) return;
  if (t.matches(".overlay") && ev.target !== t) return;   // klick inne i arket
  ev.stopImmediatePropagation();
  const ds = t.dataset;
  if (ds.plopen) { placeOpen = ds.plopen; placeAsk = null; }
  else if (ds.plclose !== undefined) { placeOpen = null; placeAsk = null; startOpen = false; }
  else if (ds.plpick) {
    const p = placeById(ds.plpick), d = dayById(placeOpen);
    if (!Array.isArray(p.gear) && p.gear !== "alla") { placeAsk = p.id; placeDraft = { gear: [] }; }
    else { choosePlace(d, p.id); if (startOpen) startPick = placePass(p) ? placePass(p).id : null; else placeOpen = null; }
  }
  else if (ds.plaskgear) { const g = placeDraft.gear; const i = g.indexOf(ds.plaskgear); if (i >= 0) g.splice(i, 1); else g.push(ds.plaskgear); }
  else if (ds.plaskdone !== undefined) {
    const p = placeById(placeAsk); p.gear = placeDraft.gear.length ? placeDraft.gear.slice() : "alla";
    choosePlace(dayById(placeOpen), p.id); placeAsk = null; if (!startOpen) placeOpen = null;
  }
  else if (ds.plpage !== undefined) { placeOpen = null; startOpen = false; placesPage = true; placeEdit = null; window.scrollTo(0, 0); }
  else if (ds.plback !== undefined) { if (placeEdit) placeEdit = null; else placesPage = false; window.scrollTo(0, 0); }
  else if (ds.pledit) {
    placeEdit = ds.pledit;
    const p = placeById(ds.pledit);
    placeDraft = p ? JSON.parse(JSON.stringify(p)) : { id: "pl-" + Date.now().toString(36), name: "", gear: [], ic: "hem" };
    window.scrollTo(0, 0);
  }
  else if (ds.plall !== undefined) placeDraft.gear = "alla";
  else if (ds.plgear) {
    if (!Array.isArray(placeDraft.gear)) placeDraft.gear = [];
    const g = placeDraft.gear, i = g.indexOf(ds.plgear);
    if (i >= 0) g.splice(i, 1); else g.push(ds.plgear);
  }
  else if (ds.plpass !== undefined) placeDraft.pass = ds.plpass || undefined;
  else if (ds.plsave !== undefined) {
    const n = document.querySelector("[data-plname]");
    placeDraft.name = ((n && n.value) || placeDraft.name || "").trim().slice(0, 30) || "Ny plats";
    // Ingen utrustning vald: platsen räknas som Allt
    if (Array.isArray(placeDraft.gear) && !placeDraft.gear.length) placeDraft.gear = "alla";
    if (!placeDraft.pass) delete placeDraft.pass;
    const L = places(), i = L.findIndex(p => p.id === placeDraft.id);
    if (i >= 0) L[i] = placeDraft; else L.push(placeDraft);
    placeEdit = null; save();
  }
  else if (ds.pldel !== undefined) {
    S.places = places().filter(p => p.id !== placeEdit);
    if (S.place === placeEdit) S.place = S.places[0].id;
    placeEdit = null; save();
  }
  else if (ds.plskip) {
    // Hoppa över en övning som inte går här, bara idag
    const d = dayById(ds.plday), w = workoutFor(d), i = d.ex.findIndex(e => e.id === ds.plskip);
    if (i >= 0) { (w.premoved = w.premoved || []).push({ idx: i, entry: d.ex[i] }); d.ex.splice(i, 1); w.pnofit = (w.pnofit || []).filter(x => x !== ds.plskip); save(); }
  }
  else if (ds.plswapnow) {
    const d = dayById(ds.plday), i = d.ex.findIndex(e => e.id === ds.plswapnow);
    if (i >= 0) { openLibrary({ kind: "workout", target: d.id, replace: i, today: true }); exLib = true; }
  }
  render();
}, true);
// Byter man flik stängs arket och platssidan
document.addEventListener("click", ev => { if ((placeOpen || placesPage) && ev.target.closest && ev.target.closest("#nav [data-tab]")) { placeOpen = null; startOpen = false; placesPage = false; placeEdit = null; } }, true);
// Namnet sparas i utkastet medan man skriver, så att det står kvar när sidan ritas om
document.addEventListener("input", ev => { if (placeDraft && ev.target.matches && ev.target.matches("[data-plname]")) placeDraft.name = ev.target.value; });

// Starta på dagens pass i schemat öppnar startarket: hela eller kort pass, plats, eller ett eget pass i stället.
// Lyssnar på window så att det hinner före fokuslägets start (som lyssnar på document).
// Ett pass som redan är påbörjat, klart eller en motionsdag startar direkt som förut.
window.addEventListener("click", ev => {
  const t = ev.target.closest && ev.target.closest("[data-focusstart]");
  if (!t || window.__directStart) return;   // __directStart: testerna startar passen direkt
  if (t.dataset.go !== undefined) { startDirect = true; startOpen = false; placeOpen = null; placeAsk = null; return; }
  const d = dayById(t.dataset.focusstart);
  if (!d || !S.plan.days.includes(d) || !d.ex.length || editDate || focus || (typeof isActDay === "function" && isActDay(d))) return;
  const w = workoutOn(logDate(), d.id);
  if (w && (w.done || w.start || Object.values(w.sets || {}).some(a => a.some(x => x && x.ok)))) return;
  ev.stopImmediatePropagation(); ev.preventDefault();
  placeOpen = d.id; placeAsk = null; startOpen = true;
  const pp = placePass(curPlace()); startPick = pp ? pp.id : null;
  render();
}, true);
document.addEventListener("click", ev => {
  const t = ev.target.closest && ev.target.closest("[data-stpick]");
  if (!t) return;
  ev.stopImmediatePropagation();
  startPick = t.dataset.stpick || null;
  render();
}, true);
