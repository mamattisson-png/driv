"use strict";
// ---------- Fokusläge under passet ----------
// En övning i taget med stora knappar. Vikt och reps ändras med − och +, och siffran går också
// att trycka på för att skriva. Skärmen hålls tänd så länge fokusläget är öppet.
// Laddas före app.js; funktionerna härifrån anropas först när appen ritas.

let focus = null;   // { dayId, idx, start, suspended? }; passet finns kvar även när man byter flik
let focusDailies = false;   // dailys visas i ett fönster ovanpå passet
let focusMore = false;      // fönstret Fler val under setet
let focusOrder = false;     // fönstret där övningarnas ordning ändras

function startFocus(dayId) {
  const d = dayById(dayId);
  if (!d || !d.ex.length) return false;
  let w = workoutOn(logDate(), d.id);
  // Kör igen: ett pass som redan är avslutat idag öppnas inte igen, utan ett nytt startas. Det gamla ligger kvar i loggen.
  if (w && w.done && w.end && !editDate) { day().workouts.push(w = { dayId: d.id, sets: {}, done: false }); save(); }
  if (d.ex.length >= 3 && !S.dragLearned) S.dragHints = (S.dragHints || 0) + 1;   // tipset om att dra visas de första gångerna
  focus = { dayId, idx: Math.max(0, d.ex.findIndex(x => !exDone(w, x))), start: (w && w.start) || Date.now() };
  chosenDay = dayId;
  keepAwake(true);
  return true;
}
function endFocus() {
  focus = null;
  focusDailies = false; focusOrder = false; focusEnd = false;
  keepAwake(false);
}

function cancelPassSheet(target) {
  const d = dayById(target.dayId);
  return `<div class="overlay" data-passcancelclose><div class="sheet endsheet" role="dialog" aria-label="Avbryt passet">
    <h2>Avbryt ${esc(d ? d.name : 'passet')}?</h2>
    <p>${target.workoutId ? 'Passets loggade set tas bort.' : 'Passet avbryts utan att sparas.'} Det räknas inte som ett genomfört pass.</p>
    <div class="col endbtns"><button class="wide dangertext" data-passcancelconfirm>Ja, avbryt passet</button>
      <button class="primary wide" data-passcancelclose>Behåll passet</button></div></div></div>`;
}

// Efter ett avbockat set: är övningen klar går fokus vidare till nästa medan vilan räknar ned
// I ett superset växlar fokus till nästa övning i varvet, och efter varvet tillbaka till gruppens början
// Dropset: övningen är inte färdig förrän dropen efter sista setet är gjord
const dropPending = (w, ex) => ex.last === "drop" && !(((w && w.sets[ex.id]) || [])[ex.sets + Math.max(1, +((w && w.drops) || {})[ex.id] || 1) - 1] || {}).ok;
function focusAfterSet(d, idx = focus && focus.idx, i = 0) {
  if (editDate || !focus || focus.suspended || focus.dayId !== d.id) return;
  const w = workoutOn(logDate(), d.id), g = ssGroup(d, focus.idx), from = focus.idx;
  if (g) {
    const next = ssNext(d, idx, i);
    if (next != null) focus.idx = next;
    else {
      const open = d.ex.findIndex((x, k) => k >= g[0] && k <= g[1] && !exDone(w, x));
      focus.idx = open >= 0 ? open : Math.min(g[1] + 1, d.ex.length - 1);
    }
  } else if (exDone(w, d.ex[focus.idx]) && !dropPending(w, d.ex[focus.idx]) && focus.idx < d.ex.length - 1) focus.idx++;
  focus.scroll = focus.idx !== from ? "top" : "active";
  focus.sel = null;
}
// Återkoppling när ett set bockas av i fokusläget: kort vibration, en rad som bekräftar setet
// (eller att övningen är klar och vilken som är nästa), nästa set markeras och vilan lyser upp.
// Allt försvinner av sig självt, inget behöver stängas.
let setFx = null;
function setFeedback(d, exId, s, o = {}) {
  if (!focus || editDate || focus.suspended || focus.dayId !== d.id) return;
  const w = workoutOn(logDate(), d.id), next = d.ex[focus.idx];
  const changed = o.from != null && focus.idx !== o.from;
  const val = hasData(s) ? fmtSet2({ kg: +s.kg || 0, reps: +s.reps || 0 }, exId) : "";
  let text;
  if (o.warm) text = `Uppvärmning klar${val ? ` · ${val}` : ""}`;
  else if (changed && next && o.inRound) text = `Nästa i varvet: ${EX[next.id].name}`;
  else if (changed && next) text = [`${EX[exId].name} klar`, `Nästa: ${EX[next.id].name}`];
  else if (d.ex.every(x => exDone(w, x))) text = d.id === "fritt" ? `${EX[exId].name} klar` : "Alla övningar klara!";
  else text = `Set klart${val ? ` · ${val}` : ""}`;
  setFx = { text, big: changed, rest: !!o.rest, t: Date.now() };
  setTimeout(applySetFx, 0);
}
function applySetFx() {
  const fx = setFx; setFx = null;
  if (!fx || !document.querySelector(".focus")) return;
  try { if (navigator.vibrate) navigator.vibrate(fx.big ? [20, 60, 20] : 25); } catch (e) { /* inte tillåtet */ }
  document.querySelectorAll(".fxbanner").forEach(b => b.remove());
  const b = document.createElement("div");
  b.className = `fxbanner ${fx.big ? "big" : ""}`; b.setAttribute("role", "status");
  b.innerHTML = `${icon("check", 16)}${Array.isArray(fx.text) ? `<span class="col"><b>${esc(fx.text[0])}</b><span>${esc(fx.text[1])}</span></span>` : `<span>${esc(fx.text)}</span>`}`;
  document.body.appendChild(b);
  setTimeout(() => b.classList.add("out"), fx.big ? 1900 : 1300);
  setTimeout(() => b.remove(), fx.big ? 2300 : 1700);
  const a = document.querySelector(".focus .fset.active");
  if (a) a.classList.add("arrive");
  const r = fx.rest && document.querySelector(".focus .frest.on");
  if (r) r.classList.add("restpulse");
}
// Ta bort övningen man står på, bara från dagens pass. Setten tas bort med den; Ångra i 5 sekunder.
// Passet får tillbaka övningen nästa dag eller om passet avbryts (restoreRemoved).
let focusRemoved = null;
function removeFocusEx() {
  const d = dayById(focus.dayId), idx = focus.idx, entry = d && d.ex[idx];
  if (!entry || d.ex.length < 2) return;
  const w = workoutFor(d), prevSs = idx > 0 && !!d.ex[idx - 1].ss;
  focusRemoved = { dayId: d.id, idx, entry: JSON.parse(JSON.stringify(entry)), prevSs, sets: w.sets[entry.id], warm: w.warm && w.warm[entry.id], at: Date.now() };
  // Ett superset hålls ihop: övningen före länkas vidare som den borttagna var länkad
  if (prevSs && !entry.ss) delete d.ex[idx - 1].ss;
  d.ex.splice(idx, 1);
  delete w.sets[entry.id]; if (w.warm) delete w.warm[entry.id];
  if (w.added && w.added.includes(entry.id)) w.added = w.added.filter(x => x !== entry.id);   // tillagd idag: bara borta
  else (w.removed = w.removed || []).push({ idx, entry: focusRemoved.entry, prevSs });
  focus.idx = Math.min(idx, d.ex.length - 1); focus.sel = null;
  clearTimeout(removeFocusEx.t);
  removeFocusEx.t = setTimeout(() => { if (focusRemoved && Date.now() - focusRemoved.at >= 5000) { focusRemoved = null; render(); } }, 5100);
}
function undoFocusRemove() {
  const r = focusRemoved, d = r && dayById(r.dayId);
  if (!d || Date.now() - r.at > 5000) { focusRemoved = null; return; }
  const w = workoutFor(d);
  d.ex.splice(Math.min(r.idx, d.ex.length), 0, r.entry);
  if (r.prevSs && r.idx > 0) d.ex[r.idx - 1].ss = true;
  if (r.sets) w.sets[r.entry.id] = r.sets;
  if (r.warm) (w.warm = w.warm || {})[r.entry.id] = r.warm;
  if (w.removed) { w.removed = w.removed.filter(x => x.entry.id !== r.entry.id); if (!w.removed.length) delete w.removed; }
  focus.idx = r.idx; focus.sel = null; focusRemoved = null;
}
// Bekräfta manuell inmatning separat från att avsluta setet.
let editingSetInput = null;
function clearSetEditing() {
  editingSetInput = null;
  document.body.classList.remove("set-editing");
  document.body.style.removeProperty("--set-edit-height");
}
function fitSetEditingViewport() {
  if (editingSetInput && window.visualViewport) document.body.style.setProperty("--set-edit-height", `${window.visualViewport.height}px`);
}
if (window.visualViewport) window.visualViewport.addEventListener("resize", fitSetEditingViewport);

function confirmSetInput() {
  const input = editingSetInput;
  if (input && input.isConnected) {
    input.dispatchEvent(new Event("change", { bubbles: true }));
    input.blur();
  }
  clearSetEditing();
}
document.addEventListener("focusin", ev => {
  if (ev.target.matches(".bignum input[data-set]")) {
    editingSetInput = ev.target;
    document.body.classList.add("set-editing");
    fitSetEditingViewport();
  }
});
document.addEventListener("focusout", () => setTimeout(() => {
  if (!editingSetInput) return;
  const active = document.activeElement;
  if (active !== editingSetInput && !active.matches("[data-setconfirm]")) clearSetEditing();
}, 0));
// Behåll fältets fokus tills klicket på OK är färdigt även på pekskärm.
document.addEventListener("pointerdown", ev => {
  if (ev.target.closest("[data-setconfirm]")) ev.preventDefault();
});
document.addEventListener("click", ev => {
  if (ev.target.closest("[data-setconfirm]") || (editingSetInput && ev.target.closest(".fbar .fdone"))) {
    ev.preventDefault(); ev.stopImmediatePropagation(); confirmSetInput();
  }
}, true);
document.addEventListener("keydown", ev => {
  if (ev.key === "Enter" && ev.target.matches(".bignum input[data-set]")) {
    ev.preventDefault(); confirmSetInput();
  }
});

// Anropas efter varje ritning: nästa set (eller nästa övning) hamnar i bild
function afterFocusRender() {
  if (editingSetInput && !editingSetInput.isConnected) clearSetEditing();
  fitBigNums();
  if (!focus || !focus.scroll || tab !== "pass" || editDate || focus.suspended) return;
  const where = focus.scroll;
  focus.scroll = null;
  const pane = document.querySelector(".focus-scroll");
  if (where === "top") { if (pane) pane.scrollTop = 0; }
  else {
    const a = document.querySelector(".fset.active");
    if (a && a.scrollIntoView) a.scrollIntoView({ block: "nearest" });
  }
}

// Stegstorlek: hantlar 2 kg, annars 2,5 kg; reps 1; sekunder 5
const stepFor = (exId, f) => f === "kg" ? (EX[exId].hold === "db" ? 2 : 2.5) : isTimed(exId) ? 5 : 1;

// ---------- Uppvärmning ----------
// Lättare set före arbetsseten (ex.warm st). De loggas i w.warm och räknas inte i statistiken eller i om passet är klart.
const warmCount = ex => Math.max(0, Math.min(5, +ex.warm || 0));
const warmSets = (w, exId) => (w && w.warm && w.warm[exId]) || [];
function warmAt(d, exId, i) {
  const w = workoutFor(d), all = w.warm || (w.warm = {}), a = all[exId] || (all[exId] = []);
  return (a[i] = a[i] || {});
}
// Förslag: en stegring upp mot arbetsvikten (40–80 %), avrundat till viktsteget. Sista uppvärmningen har färre reps.
function warmHint(d, ex, i) {
  const n = warmCount(ex), work = +liveHint(d, ex, 0).kg || 0, step = stepFor(ex.id, "kg");
  const frac = n <= 1 ? 0.6 : 0.4 + 0.4 * i / (n - 1);
  const kg = work ? Math.max(0, Math.round(work * frac / step) * step) : "";
  return { kg, reps: n > 1 && i === n - 1 ? 5 : 8 };
}

function stepSet(d, exId, i, f, dir, warm = false) {
  const ex = d.ex.find(x => x.id === exId);
  const s = warm ? warmAt(d, exId, i) : setAt(d, exId, i), hint = warm ? warmHint(d, ex, i) : liveHint(d, ex, i);
  // Ett tomt fält visar förslaget (dagens mål eller förra gången); stegen utgår från det
  const shown = +hint[f] || (f === "reps" ? repRange(ex.reps).lo : 0);
  const cur = s[f] === undefined || s[f] === "" ? shown : +s[f];
  const next = cur + dir * stepFor(exId, f);
  s[f] = clampSet(exId, f, f === "kg" ? Math.round(next * 4) / 4 : Math.round(next));
}

// Stora − och + runt talet; talet går också att trycka på och skriva
function bigStepper(exId, i, f, val, hint, label, unit, warm = false) {
  const w = warm ? ' data-w="1"' : "";
  const btn = (dir, txt) => `<button class="bstep" data-step="${f}" data-ex="${exId}" data-i="${i}"${w} data-dir="${dir}" aria-label="${txt} ${label.toLowerCase()}, ${warm ? "uppvärmning" : "set"} ${i + 1}">${icon(dir > 0 ? "plus" : "minus", 26)}</button>`;
  return `<section class="bigstep" aria-label="${label}">
    <div class="bigrow">${btn(-1, "Minska")}
      <label class="bignum"><input type="number" inputmode="${f === "kg" ? "decimal" : "numeric"}" step="${f === "kg" ? 0.25 : 1}" min="0" max="${setMax(exId, f)}"
        value="${val ?? ""}" placeholder="${hint ?? ""}" enterkeyhint="done" data-set="${exId}" data-i="${i}"${w} data-f="${f}" aria-label="${label}, ${warm ? "uppvärmning" : "set"} ${i + 1}"><span class="klabel">${unit || label}</span></label>
      ${btn(1, "Öka")}</div></section>`;
}

function fitBigNums() {
  for (const el of document.querySelectorAll(".bignum input")) el.style.width = `calc(${Math.max(1, String(el.value || el.placeholder).length) + 0.4}ch + 24px)`;
}
document.addEventListener("input", ev => { if (ev.target.closest && ev.target.closest(".bignum")) fitBigNums(); });
// Trycker man i ett tal markeras det, så att det man skriver ersätter det i stället för att hamna bredvid
document.addEventListener("focusin", ev => { const el = ev.target; if (el.matches && el.matches(".bignum input") && el.value) setTimeout(() => { try { el.select(); } catch (e) { /* ingen markering */ } }, 0); });

const restText = sec => `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, "0")}`;
// Passets klocka: tiden sedan passet startade
function clockText(ms) {
  const s = Math.max(0, Math.floor(ms / 1000)), h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60;
  return h ? `${h}:${String(m).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}` : `${m}:${String(s % 60).padStart(2, "0")}`;
}
setInterval(() => {
  for (const el of document.querySelectorAll(".ftimer[data-start]")) el.textContent = clockText(Date.now() - +el.dataset.start);
}, 1000);

let focusEnd = false;   // fönstret Avsluta passet

function focusView() {
  const d = dayById(focus.dayId);
  if (!d || !d.ex.length) { endFocus(); return VIEWS.pass(); }
  focus.idx = Math.min(focus.idx, d.ex.length - 1);
  const ex = d.ex[focus.idx], w = workoutOn(logDate(), d.id);
  const sets = (w && w.sets[ex.id]) || [], warm = warmSets(w, ex.id), nW = warmCount(ex);
  const prev = lastSets(ex.id), target = todayTarget(ex);
  const bw = !!EX[ex.id].bw, timed = isTimed(ex.id), stretch = EX[ex.id].cat === "stretch";
  // Alla set i ordning: uppvärmningen först, sedan arbetsseten
  const all = [...Array.from({ length: nW }, (_, i) => ({ w: true, i })), ...Array.from({ length: ex.sets }, (_, i) => ({ w: false, i }))];
  // Dropset: när sista setet är klart dyker en drop upp direkt efter, lättare och utan vila
  // Fler drops läggs till med "+ En drop till" (w.drops); varje drop visas när den före är klar
  const nDrops = ex.last === "drop" ? Math.max(1, +((w && w.drops) || {})[ex.id] || 1) : 0;
  for (let k = 0; k < nDrops; k++) if (sets[ex.sets - 1 + k] && sets[ex.sets - 1 + k].ok) all.push({ w: false, i: ex.sets + k, drop: true, k }); else break;
  const lastDrop = all.length && all[all.length - 1].drop ? all[all.length - 1] : null;
  const amrapAt = s => ex.last === "amrap" && !s.w && !s.drop && s.i === ex.sets - 1;
  const dropAt = s => ex.last === "drop" && !s.w && !s.drop && s.i === ex.sets - 1;
  const stOf = s => (s.w ? warm[s.i] : sets[s.i]) || {};
  const active = all.findIndex(s => !stOf(s).ok);
  const sel = focus.sel != null && all[focus.sel] ? focus.sel : active >= 0 ? active : all.length - 1;
  const g = ssGroup(d, focus.idx);
  const fmt = v => fmtSet2({ kg: +v.kg || 0, reps: +v.reps || 0 }, ex.id);
  const badge = s => s.w ? `U${s.i + 1}` : s.drop ? "D" : `${s.i + 1}`;
  const okAttrs = s => `data-ok="${ex.id}" data-i="${s.i}"${s.w ? ' data-w="1"' : ""}`;
  let setAction = "";
  const rows = all.map((s, k) => {
    const v = stOf(s), h = s.w ? warmHint(d, ex, s.i) : liveHint(d, ex, s.i), p = !s.w && !s.drop && prev ? hintSet(prev, s.i) : null;
    if (s.drop) { const st = stepFor(ex.id, "kg"), top = +((sets[s.i - 1] || {}).kg) || +h.kg || 0; h.kg = top ? Math.max(st, Math.round(top * 0.75 / st) * st) : h.kg; }
    const cls = `fset ${v.ok ? "done" : ""} ${s.w ? "warm" : ""} ${k === sel ? "active" : ""}`;
    if (k === sel) {
      const kg = bigStepper(ex.id, s.i, "kg", v.kg, h.kg || 0, bw ? "Extra vikt" : "Vikt", "kg", s.w);
      const reps = bigStepper(ex.id, s.i, "reps", v.reps, amrapAt(s) ? "max" : h.reps || repRange(ex.reps).lo || "", timed ? "Sekunder" : "Reps", timed ? "sek" : "reps", s.w);
      const fields = stretch ? reps : bw ? reps + kg : kg + reps;
      const note = s.w ? (hasData(h) ? `Förslag: ${fmt(h)}` : "Lättare set före") : s.drop ? "Ca 25 % lättare, ingen vila" : amrapAt(s) ? "Så många du klarar" : p && hasData(p) ? `Förra gången: ${fmt(p)}` : "";
      const inRound = !s.w && g && ssNext(d, focus.idx, s.i) != null;
      const doneTxt = v.ok ? "" : s.w ? "Klar med uppvärmning" : s.drop ? "Klar med drop" : dropAt(s) ? "Klar · direkt till drop" : g ? (inRound ? "Klar · nästa i varvet" : "Klar · vila efter varvet") : "Klar med set";
      const btn = v.ok
        ? (active >= 0 ? `<button class="wide fdone ghostbtn" data-fsel="${active}">Till ${all[active].w ? "uppvärmning" : "set"} ${badge(all[active])}</button>` : "")
        : `<button class="primary wide fdone" ${okAttrs(s)}>${s.drop && s.k + 1 < nDrops ? "Klar · direkt till nästa drop" : doneTxt}</button>`;
      setAction = btn;
      return `<li class="${cls}"><div class="fsethead">
        <b class="grow">${s.w ? `Uppvärmning ${s.i + 1}` : s.drop ? `Drop${nDrops > 1 ? ` ${s.k + 1}` : ""}` : `Set ${s.i + 1}`}${amrapAt(s) ? ` <span class="settag">Max reps</span>` : dropAt(s) ? ` <span class="settag">Dropset</span>` : ""}</b>${note ? `<span class="muted small">${note}</span>` : ""}
        ${s.w ? `<button class="fwarmdel" data-warmdel="${ex.id}" data-wi="${s.i}" aria-label="Ta bort uppvärmning ${s.i + 1}">${icon("close", 16)}</button>` : ""}</div>
        ${fields}${s.drop && s === lastDrop && s.k < 3 && !v.ok ? `<button class="chipbtn dropmore" data-dropmore="${ex.id}">${icon("plus", 14)}En drop till efter den här</button>` : ""}</li>`;
    }
    return "";
  });
  const currentRows = rows[sel] || "";
  // Seten som streck: klara gröna, det valda vitt, uppvärmning smalare. Tryck för att välja ett annat set.
  const segs = `<div class="fsegs" role="group" aria-label="Set">${all.map((s, k) => { const v = stOf(s), h = s.w ? warmHint(d, ex, s.i) : liveHint(d, ex, s.i), val = v.ok && hasData(v) ? fmt(v) : hasData(h) ? fmt(h) : "";
    return `<button class="fseg ${v.ok ? "ok" : ""} ${k === sel ? "on" : ""} ${s.w ? "w" : ""} ${s.drop ? "d" : ""}" data-fsel="${k}" aria-label="${s.w ? "Uppvärmning" : s.drop ? "Drop" : "Set"} ${s.i + 1}${v.ok ? ", klart" : ""}${val ? `, ${val}` : ""}"><i></i><small>${badge(s)}</small></button>`; }).join("")}</div>`;
  // Superset: varvet man är på och övningarna i gruppen
  const round = g ? Math.min(...d.ex.slice(g[0], g[1] + 1).map(x => ((w && w.sets[x.id]) || []).filter(z => z && z.ok).length)) + 1 : 0;
  const rounds = g ? Math.max(...d.ex.slice(g[0], g[1] + 1).map(x => x.sets)) : 0;
  const ss = g ? `<section class="ssband" aria-label="Superset"><div class="row between"><span class="klabel sscap">${icon("swap", 14)}Superset · varv ${Math.min(round, rounds)} av ${rounds}</span>
      <button class="link small" data-ss="${d.id}" data-idx="${focus.idx === g[1] ? focus.idx - 1 : focus.idx}">Dela upp</button></div>
      <div class="sstabs" role="tablist" aria-label="Superset">${d.ex.slice(g[0], g[1] + 1).map((x, k) =>
      `<button role="tab" aria-selected="${g[0] + k === focus.idx}" class="${g[0] + k === focus.idx ? "on" : ""}" data-focusgo="${g[0] + k}"><b>${String.fromCharCode(65 + ssIndex(d, g[0]))}${k + 1}</b> ${esc(EX[x.id].name)}</button>`).join("")}</div></section>` : "";
  const ssPick = !g && focus.ssPick ? (() => {
    // Välj vilken övning som körs ihop med den här; den flyttas till direkt efter
    const free = d.ex.map((x, k) => ({ x, k })).filter(({ k }) => k !== focus.idx && !ssGroup(d, k));
    return `<div class="sspick"><div class="row between"><span class="muted small">Kör ihop med</span><button class="small ghost iconbtn" data-sspick aria-label="Avbryt">${icon("close", 18)}</button></div>
      <div class="chips">${free.map(({ x, k }) => `<button data-sspair="${k}">${esc(EX[x.id].name)}</button>`).join("") || `<span class="muted small">Alla andra övningar ingår redan i ett superset.</span>`}</div></div>`;
  })() : "";
  const prevTop = prev && topSet(prev);
  const why = target && { hold: " Samma vikt, sikta på hela intervallet.", down: " Vikten backar ett steg så att du klarar alla reps.", deload: " Du har stått still tre gånger: ett lättare pass nu, sedan uppåt igen." }[target.kind] || "";
  const tip = target ? `${prevTop ? `Förra gången ${fmt(prevTop)}. ` : ""}Prova <b>${fmtTarget(target, ex.id)}</b>.${why}`
    : timed ? `Första gången: håll i ${esc(String(ex.reps).replace(/-/g, "–").replace(/\s*(s|sek(under)?)\b/, " s"))}.`
    : bw ? `Första gången: gör ${esc(String(ex.reps).replace(/-/g, "–"))} reps.`
    : `Första gången: välj en vikt du klarar ${esc(String(ex.reps).replace(/-/g, "–"))} gånger.`;
  const allDone = active < 0;
  const resting = rest.el && rest.end > Date.now();
  // Nästa övning som inte är klar: först efter den här, annars någon tidigare. Passet är klart först när alla är gjorda.
  const after = g ? g[1] + 1 : focus.idx + 1, undone = k => k !== focus.idx && !(g && k >= g[0] && k <= g[1]) && !exDone(w, d.ex[k]);
  const nextIdx = [...d.ex.keys()].filter(k => k >= after).find(undone) ?? [...d.ex.keys()].find(undone), next = nextIdx != null ? d.ex[nextIdx] : null;
  const main = !allDone
    ? `<div class="fbar-action grow">${setAction}</div>`
    : next ? `<button class="primary grow" data-focusgo="${nextIdx}">Nästa: ${esc(EX[next.id].name)}</button>`
    : d.id === "fritt" ? `<button class="fbar-end" data-finish="${d.id}" data-focusend>Avsluta</button><button class="primary grow" data-faddex>${icon("plus", 16)}Nästa övning</button>`
    : w && w.done ? `<button class="primary grow" data-finish="${d.id}" data-focusend>Avsluta pass</button>`
    : `<button class="primary grow" data-finish="${d.id}" data-focusend>Spara och avsluta</button>`;
  const dList = dailyList(logDate()), dDone = dList.filter(e => dailyDone(logDate(), e.id)).length;
  const start = focus.start || Date.now();
  // Under setet bara det man gör oftast; resten under Mer, grupperat efter övningen och passet

  const moreRow = (ic, title, sub, attrs) => `<button class="h3-row fmrow" ${attrs}><span class="h3-ic">${icon(ic, 18)}</span><span class="grow"><b>${title}</b>${sub ? `<small>${sub}</small>` : ""}</span></button>`;
  const moreSheet = focusMore ? `<div class="overlay" data-fmoreclose><div class="sheet fmoresheet" role="dialog" aria-label="Fler val">
    <div class="row between"><h2 class="sheeth">Fler val</h2><button class="small ghost iconbtn" data-fmoreclose aria-label="Stäng">${icon("close", 18)}</button></div>
    <div class="klabel">${esc(EX[ex.id].name)}</div>
    <section class="h3-list">
      ${moreRow("plus", "Ett set till", `${ex.sets} set nu`, `data-setcount="1" data-ex="${ex.id}"`)}
      ${ex.sets > 1 ? moreRow("minus", "Ett set färre", `${ex.sets} set nu`, `data-setcount="-1" data-ex="${ex.id}"`) : ""}
      ${nW < 5 && !stretch && !timed && !simpleMode() ? moreRow("plus", "Uppvärmningsset", nW ? `${nW} lagt till` : "Ett lättare set före arbetsseten", `data-warmadd="${ex.id}"`) : ""}
      ${nW ? moreRow("minus", "Ta bort ett uppvärmningsset", nW === 1 ? "Det som lagts till" : `${nW} lagt till · tar bort det sista`, `data-warmdel="${ex.id}"`) : ""}
      ${moreRow("swap", "Byt övning", "Bara i dag eller även framåt", `data-fswap="${focus.idx}"`)}
      ${!g && d.ex.length > 1 && !simpleMode() ? moreRow("swap", "Kör som superset", "Välj övningen den körs ihop med", "data-sspick") : ""}
      ${d.ex.length > 1 ? moreRow("minus", "Ta bort övning", "Bara från dagens pass", "data-fremove") : ""}
    </section>
    <div class="klabel">Passet</div>
    <section class="h3-list">
      ${dList.length && dailysOn() ? moreRow("check", `Dailys ${dDone}/${dList.length}`, "Gör dem mellan seten", "data-fdopen") : ""}
      ${moreRow("plus", "Lägg till övning", "", "data-faddex")}
      ${d.ex.length > 1 ? moreRow("list", "Ändra ordning", "", "data-forder") : ""}
      ${simpleMode() ? "" : moreRow("timer", "Stretch under vilan", S.restStretch === false ? "Av · tryck för att visa förslag" : "På · tryck för att stänga av", "data-vsoff")}
    </section></div></div>` : "";
  return `<div class="focus"><div class="focus-scroll">
    <header class="fhead"><button class="fhbtn" data-fend>Avsluta</button>
      <span class="fclock"><span class="klabel">${esc(d.name)}</span><b class="ftimer" data-start="${start}">${clockText(Date.now() - start)}</b></span>
      <button class="fhbtn fhmore ${focusMore ? "on" : ""}" data-fmore aria-expanded="${focusMore}" aria-label="Fler val">${icon("more", 20)}</button></header>
    ${stepRow(d, w)}
    ${ss}
    ${resting || (rest.el && rest.el.classList.contains("ding")) ? `<section class="fhero frestv" aria-label="Vila">
        <div class="frring" style="--p:${rest.total ? Math.round(100 * (1 - Math.max(0, rest.end - Date.now()) / 1000 / rest.total)) : 100}%"><div><b class="frest-time">${restText(Math.max(0, Math.ceil((rest.end - Date.now()) / 1000)))}</b><small>vila</small></div></div>
        <div class="frestctl" role="group" aria-label="Vila"><button data-restadd="15">+15 s</button><button class="p" data-restskip>Hoppa över</button></div>
        ${typeof restStretchRow === "function" ? restStretchRow(ex.id) : ""}</section>`
      : `<button class="fhero ffig finfo thumb" data-info="${ex.id}" aria-label="Visa hur ${esc(EX[ex.id].name)} görs">${figure(ex.id)}<span class="ibadge" aria-hidden="true">i</span></button>`}
    <div class="ftitle2"><h2>${esc(EX[ex.id].name)}${resting || (rest.el && rest.el.classList.contains("ding")) ? ` <button class="fiinfo" data-info="${ex.id}" aria-label="Visa hur ${esc(EX[ex.id].name)} görs">i</button>` : ""}</h2><span class="muted small">Övning ${focus.idx + 1} av ${d.ex.length} · ${repsText(ex)}${nW ? ` · +${nW} uppv.` : ""}</span></div>
    <div class="ftip">${icon("trend", 14)}<span>${tip}</span></div>
    ${segs}
    ${currentRows ? `<ol class="fsets" aria-label="Valt set">${currentRows}</ol>` : ""}
    ${allDone ? `<div class="fall">${icon("check", 16)}${d.id === "fritt" ? "Klart · lägg till nästa övning eller avsluta" : "Alla set klara"}</div>` : ""}
    ${ssPick}</div>
    <div class="focus-controls">${focusRemoved && Date.now() - focusRemoved.at < 5000 ? `<div class="fundo" role="status"><span>${esc(EX[focusRemoved.entry.id].name)} borttagen från dagens pass</span><button class="linkbtn2" data-fundo>Ångra</button></div>` : ""}
    <div class="fbar"><div class="fbar-row">${main}<button class="primary grow fconfirm" data-setconfirm aria-label="Bekräfta inmatning">OK</button></div></div></div>
  </div>${focusDailies ? `<div class="overlay" data-fdclose><div class="sheet">
    <div class="row between"><span class="muted small">Fläta in i passet</span>${dailyClock ? "" : `<button class="small ghost iconbtn" data-fdclose aria-label="Stäng">${icon("close", 18)}</button>`}</div>
    ${dailyClock ? dailyClockView() : dailiesCard(true)}<button class="wide" data-fdclose style="margin-top:14px">Tillbaka till passet</button></div></div>` : ""}${focusOrder ? orderSheet(d, w) : ""}${focusEnd ? endSheet(d, w) : ""}${moreSheet}${typeof restStretchSheet === "function" ? restStretchSheet() : ""}`;
}
// Avsluta: spara passet, pausa det till senare eller fortsätta träna
function endSheet(d, w) {
  const logged = w && Object.values(w.sets).some(a => a.some(x => x && x.ok));
  const done = d.ex.filter(x => exDone(w, x)).length;
  const sets = w ? Object.values(w.sets).reduce((n, a) => n + a.filter(x => x && x.ok).length, 0) : 0;
  return `<div class="overlay" data-fendclose><div class="sheet endsheet" role="dialog" aria-label="Avsluta passet">
    <h2>Avsluta passet?</h2>
    <div class="muted">${logged ? `${done} av ${d.ex.length} övningar klara · ${sets} set` : "Inget set är loggat än."}</div>
    <div class="col endbtns">
      ${logged ? `<button class="primary wide endbtn" data-finish="${d.id}" data-focusend>${icon("check", 18)}${w && w.done ? "Avsluta pass" : "Spara och avsluta"}</button>` : ""}
      <button class="${logged ? "" : "primary "}wide endbtn" data-focusexit>${icon("timer", 18)}Pausa och fortsätt senare</button>
      <button class="wide endbtn endsecondary" data-fendclose>${icon("play", 18)}Fortsätt träna</button>
      ${!w || !w.end ? `<button class="ghost endcancel dangertext" data-passcancel="${d.id}">Avbryt passet utan att spara</button>` : ""}</div></div></div>`;
}
// Namnet i en ruta: första ordet på första raden, resten på andra. Ett ord som inte får plats slutar med "…"
// i stället för att brytas mitt i ("Bänkpres / s").
function stepName(name) {
  const w = String(name).split(" "), first = w.shift();
  return `<span class="l">${esc(first)}</span>${w.length ? `<span class="l">${esc(w.join(" "))}</span>` : ""}`;
}
// Övningarna som rutor överst: klara med bock, den aktuella markerad, superset sammanlänkade.
// Upp till sex på en rad; fler delas på två rader. Med fler än åtta visas sju runt den aktuella och resten bakom "+N".
function stepRow(d, w) {
  const n = d.ex.length, MAX = 8, all = n <= MAX || focus.allSteps;
  const from = all ? 0 : Math.max(0, Math.min(focus.idx - 3, n - (MAX - 1))), to = all ? n : from + MAX - 1;
  const tile = k => { const x = d.ex[k], done = exDone(w, x), g = ssGroup(d, k);
    const ss = g ? ` ss ${k === g[0] ? "ss-first" : ""} ${k === g[1] ? "ss-last" : ""}` : "";
    // Påbörjad övning: en ring runt numret som fylls med seten (ramen är redan upptagen av supersets)
    const nOk = ((w && w.sets[x.id]) || []).filter(z => z && z.ok).length, started = !done && nOk > 0;
    const ring = started ? ` style="--p:${Math.round(100 * Math.min(1, nOk / Math.max(1, +x.sets || 1)))}%"` : "";
    return `<button data-focusgo="${k}" class="xs ${k === focus.idx ? "on" : ""} ${done ? "done" : ""} ${started ? "started" : ""}${ss}" ${k === focus.idx ? 'aria-current="step"' : ""}
      aria-label="${esc(EX[x.id].name)}${done ? ", klar" : started ? `, påbörjad, ${nOk} av ${x.sets} set` : ""}"><span class="fn"${ring}>${done ? icon("check", 11) : k + 1}</span><span class="nm">${stepName(EX[x.id].name)}</span></button>`; };
  const tiles = Array.from({ length: to - from }, (_, i) => tile(from + i)).join("");
  const more = n <= MAX ? "" : focus.allSteps ? `<button class="xs fmore" data-fstepsall>Färre</button>`
    : `<button class="xs fmore" data-fstepsall aria-label="Visa alla ${n} övningar">+${n - (to - from)}</button>`;
  const count = to - from + (more ? 1 : 0), cols = count <= 6 ? count : Math.ceil(count / 2);
  // Diskret tips de första gångerna, tills man har dragit en gång
  const hint = n >= 3 && !S.dragLearned && (S.dragHints || 0) <= 5 ? `<div class="fhint">Dra för att ändra ordning</div>` : "";
  return `<div class="fsteps" role="group" aria-label="Övningar i passet" style="grid-template-columns:repeat(${cols},minmax(0,1fr))">${tiles}${more}</div>${hint}`;
}
// Passets ordning: pilar flyttar en övning ett steg upp eller ned
function orderSheet(d, w) {
  return `<div class="overlay" data-forderclose><div class="sheet"><div class="row between"><h2>Ordning</h2>
      <button class="small ghost iconbtn" data-forderclose aria-label="Stäng">${icon("close", 18)}</button></div>
    <ol class="forder">${d.ex.map((x, k) => `<li class="${k === focus.idx ? "on" : ""}"><span class="fn">${exDone(w, x) ? icon("check", 12) : k + 1}</span>
      <span class="grow">${esc(EX[x.id].name)}</span>
      <button class="small ghost iconbtn" data-fmove="${k}" data-dir="-1" aria-label="Flytta ${esc(EX[x.id].name)} upp" ${k ? "" : "disabled"}>${icon("up", 18)}</button>
      <button class="small ghost iconbtn" data-fmove="${k}" data-dir="1" aria-label="Flytta ${esc(EX[x.id].name)} ned" ${k < d.ex.length - 1 ? "" : "disabled"}>${icon("down", 18)}</button></li>`).join("")}</ol>
    ${d.ex.some(x => x.ss) ? `<div class="muted small" style="margin-top:8px">Flyttar du en övning i ett superset bryts supersetet.</div>` : ""}
    <button class="primary wide" data-forderclose style="margin-top:14px">Klar</button></div></div>`;
}
// Bokstaven för ett superset: A för passets första, B för nästa …
function ssIndex(d, start) {
  let n = 0;
  for (let i = 0; i < start; i++) { const g = ssGroup(d, i); if (g && g[0] === i) n++; }
  return n;
}

// Passet: en numrerad rad per övning med set och reps, och förra gången till höger.
// Tryck på en rad för att öppna fokusläget på just den övningen.
function passOverview(d, w) {
  // Ett sparat pass är låst: övningarna öppnas först när man trycker Öppna igen
  const locked = !!(w && w.done && !editDate);
  const next = w && !w.done ? d.ex.findIndex(x => !exDone(w, x)) : 0;
  return `<ol class="exlist">
    ${d.ex.map((ex, i) => {
      const sets = (w && w.sets[ex.id]) || [], n = sets.filter(x => x && x.ok).length, all = exDone(w, ex);
      const prev = lastSets(ex.id), top = prev && topSet(prev);
      const g = ssGroup(d, i), pos = g ? (i === g[0] ? "first" : i === g[1] ? "last" : "mid") : "";
      // Det man faktiskt gjorde: varje set som vikt × reps, och PB när toppsetet slår allt före den här veckan
      const okSets = sets.filter(x => x && x.ok && hasData(x));
      const done1 = okSets.length ? okSets.map(x => +x.kg && !EX[ex.id].bw ? `${fmtNum(+x.kg)}×${+x.reps || 0}` : `${+x.reps || 0}${EX[ex.id].bw && +x.kg ? ` +${fmtNum(+x.kg)} kg` : ""}`).join(" · ") : "";
      const best = okSets.length && bestBefore(ex.id, weekStart(logDate())), pb = okSets.length && (!best || betterSet(topSet(okSets), best)) && best;
      const right = n && !all ? `<span class="setcount">${n}/${ex.sets}</span>`
        : all ? `<span class="setcount ok">${icon("check", 16)}</span>`
        : top ? `<span class="exprev"><span class="muted small">Förra gången</span><b>${fmtSet2({ kg: +top.kg || 0, reps: +top.reps || 0 }, ex.id)}</b></span>` : "";
      return `<li>${g && i === g[0] ? `<div class="klabel sscap">${icon("swap", 13)}Superset</div>` : ""}<${locked ? "div" : "button"} class="exrow2 ${all ? "done" : ""} ${g ? `ss ss-${pos}` : ""}" ${locked ? "" : `data-focusex="${i}"`}>
        <span class="exnum ${i === next && !all ? "next" : ""}">${all ? icon("check", 16) : i + 1}</span>
        <span class="grow"><b>${esc(EX[ex.id].name)}${pb ? ` <span class="pbtag">PB</span>` : ""}</b>${done1 ? `<span class="exdone-sets">${done1}${isTimed(ex.id) ? " s" : ""}</span>` : ""}<span class="muted small">${g ? `<span class="sstag">${String.fromCharCode(65 + ssIndex(d, g[0]))}${i - g[0] + 1}</span> · ` : ""}${repsText(ex)}${warmCount(ex) ? ` <span class="warmtag">+${warmCount(ex)} uppv.</span>` : ""}</span></span>
        ${right}</${locked ? "div" : "button"}></li>`;
    }).join("")}
  </ol>`;
}

// Ett pass i efterhand: alla övningar och set på en gång, med förra (eller nästa) gångens vikter
// som förslag i fälten. "Fyll i som förslaget" loggar hela passet med ett tryck.
function pastLog(d, w, fix = false) {
  const done = d.ex.filter(x => exDone(w, x)).length;
  return `<section class="card kmeal exlist pastlog">
    <div class="khead">${tag(d.type)}<span class="grow">${passBand(d)}</span><span>${done} / ${d.ex.length} klara</span></div>
    <div class="kbody" ${fix ? "hidden" : ""}><button class="wide" data-fillall="${d.id}">↻ Fyll i hela passet som förslaget</button>
      <div class="muted small" style="margin-top:6px">Förslagen kommer från passet före eller efter. Ändra det som inte stämmer.</div></div>
    ${d.ex.map(ex => {
      const sets = (w && w.sets[ex.id]) || [], bw = !!EX[ex.id].bw;
      let rows = "";
      for (let i = 0; i < ex.sets; i++) {
        const st = sets[i] || {}, h = liveHint(d, ex, i);
        const inp = (f, v, ph, label) => `<input type="number" inputmode="${f === "kg" ? "decimal" : "numeric"}" step="${f === "kg" ? 0.25 : 1}" min="0" max="${setMax(ex.id, f)}"
          value="${v ?? ""}" placeholder="${ph ?? ""}" data-set="${ex.id}" data-i="${i}" data-f="${f}" aria-label="${label}, set ${i + 1}">`;
        rows += `<div class="pset ${st.ok ? "done" : ""}"><span class="muted small">Set ${i + 1}</span>
          ${inp("kg", st.kg, h.kg || "", bw ? "Extra vikt" : "Vikt")}<span class="muted small">${bw ? "+kg" : "kg"} ×</span>
          ${inp("reps", st.reps, h.reps, isTimed(ex.id) ? "Sekunder" : "Reps")}<span class="muted small">${isTimed(ex.id) ? "s" : "reps"}</span>
          <button class="done-btn ${st.ok ? "on" : ""}" data-ok="${ex.id}" data-i="${i}" aria-label="Set ${i + 1} klart">✓</button></div>`;
      }
      return `<div class="pex"><div class="row pexhead"><span class="thumb xs" aria-hidden="true">${figure(ex.id)}</span>
        <b class="grow">${esc(EX[ex.id].name)}</b><span class="muted small">${ex.sets} × ${esc(ex.reps)}</span></div>${rows}</div>`;
    }).join("")}
  </section>`;
}

// ---------- Skärmen tänd ----------
let wakeLock = null;
async function keepAwake(on) {
  try {
    if (on && !wakeLock && navigator.wakeLock && document.visibilityState === "visible") {
      wakeLock = await navigator.wakeLock.request("screen");
      wakeLock.addEventListener("release", () => { wakeLock = null; });
    } else if (!on && wakeLock) {
      const l = wakeLock;
      wakeLock = null;
      await l.release();
    }
  } catch (e) { /* stöds inte eller nekades: appen fungerar ändå */ }
}
// Låset släpps automatiskt när appen göms; ta det igen när man kommer tillbaka
document.addEventListener("visibilitychange", () => {
  if (focus && document.visibilityState === "visible") keepAwake(true);
});

document.addEventListener("click", ev => {
  const cancel = ev.target.closest('[data-passcancel],[data-passcancelconfirm],[data-passcancelclose]');
  if (cancel) {
    if (cancel.classList.contains('overlay') && ev.target !== cancel) return;
    if (cancel.dataset.passcancel !== undefined) {
      const w = workoutOn(logDate(), cancel.dataset.passcancel);
      if (editDate || w && w.end) return;
      if (w && !w._id) save();
      modal = {cancelPass:{dayId:cancel.dataset.passcancel,date:TODAY,workoutId:w ? w._id : null}};
      focusEnd = false;
    } else if (cancel.dataset.passcancelclose !== undefined) modal = null;
    else {
      const target = modal && modal.cancelPass;
      const w = target && workoutOn(target.date,target.dayId);
      const same = target && (w ? !w.end && w._id === target.workoutId : target.workoutId === null);
      if (target && !editDate && target.date === TODAY && same) {
        if (w) {
          restoreSwaps(dayById(target.dayId), w); dropAdded(dayById(target.dayId), w); restoreRemoved(dayById(target.dayId), w);
          day(target.date).workouts = workoutsOn(target.date).filter(x => x !== w);
        }
        if (!focus || focus.dayId === target.dayId) { endFocus(); stopRest(); }
        chosenDay = target.dayId; passOpen = true;
        save();
      }
      modal = null;
    }
    render(); return;
  }
  const t = ev.target.closest("[data-step],[data-focusgo],[data-focusexit],[data-focusend],[data-focusstart],[data-focusex],[data-fdopen],[data-fdclose],[data-fsel],[data-sspick],[data-sspair],[data-forder],[data-forderclose],[data-fmove],[data-fstepsall],[data-fswap],[data-faddex],[data-fremove],[data-fundo],[data-fmore],[data-fmoreclose],[data-fend],[data-fendclose]");
  if (!t || t.disabled) return;
  if (t.classList.contains("overlay") && ev.target !== t) return;   // klick inne i fönstret
  const ds = t.dataset;
  if (ds.fdopen !== undefined || ds.fdclose !== undefined) { focusDailies = ds.fdopen !== undefined; dailyEditing = false; render(); return; }
  if (ds.fmore !== undefined) { focusMore = !focusMore; render(); return; }
  if (ds.fmoreclose !== undefined) { if (ev.target.closest(".fmoresheet") && !ev.target.closest("button")) return; focusMore = false; render(); return; }
  if (ds.fremove !== undefined) { removeFocusEx(); save(); render(); return; }
  if (ds.fundo !== undefined) { undoFocusRemove(); save(); render(); return; }
  if (ds.faddex !== undefined) { openLibrary({ kind: "workout", target: focus.dayId, today: true }); render(); return; }
  if (ds.fswap !== undefined) { openLibrary({ kind: "workout", target: focus.dayId, replace: +ds.fswap, today: true }); render(); return; }
  if (ds.fend !== undefined || ds.fendclose !== undefined) { focusEnd = ds.fend !== undefined; render(); return; }
  if (ds.fstepsall !== undefined) { focus.allSteps = !focus.allSteps; render(); return; }
  if (ds.forder !== undefined || ds.forderclose !== undefined) { focusOrder = ds.forder !== undefined; render(); return; }
  if (ds.fmove !== undefined) {
    // Byter plats med grannen; ett superset som berörs bryts. Fokus stannar på samma övning.
    const d = dayById(focus.dayId), a = Math.min(+ds.fmove, +ds.fmove + +ds.dir), b = a + 1;
    if (a < 0 || b >= d.ex.length) return;
    const cur = d.ex[focus.idx];
    for (const i of [a - 1, a, b]) if (d.ex[i]) d.ex[i].ss = false;
    [d.ex[a], d.ex[b]] = [d.ex[b], d.ex[a]];
    focus.idx = d.ex.indexOf(cur);
    save(); render(); return;
  }
  if (ds.focusend !== undefined) { endFocus(); return; }   // själva sparandet sköts av data-finish
  if (ds.focusstart) { tab = "pass"; editing = false; if (typeof trSheet !== "undefined") trSheet = null; startFocus(typeof placeBeforeStart === "function" ? placeBeforeStart(ds.focusstart) : ds.focusstart); }
  else if (ds.focusex !== undefined) { if (startFocus(currentPassDay().id)) focus.idx = +ds.focusex; }
  else if (ds.focusexit !== undefined) { stopRest(); endFocus(); passOpen = true; }
  else if (ds.focusgo !== undefined) { focus.idx = Math.max(0, +ds.focusgo); focus.sel = null; focus.ssPick = false; }
  else if (ds.fsel !== undefined) { focus.sel = +ds.fsel; focus.scroll = "active"; }
  else if (ds.sspick !== undefined) focus.ssPick = !focus.ssPick;
  else if (ds.sspair !== undefined) {
    // Den valda övningen flyttas till direkt efter den här och kopplas ihop med den
    const d = dayById(focus.dayId), k = +ds.sspair, [x] = d.ex.splice(k, 1);
    if (k < focus.idx) focus.idx--;
    d.ex.splice(focus.idx + 1, 0, x);
    d.ex[focus.idx].ss = true;
    focus.ssPick = false;
  }
  else if (ds.step) stepSet(currentPassDay(), ds.ex, +ds.i, ds.step, +ds.dir, ds.w !== undefined);
  save();
  render();
  if (ds.focusgo !== undefined || ds.focusstart || ds.focusex !== undefined) {
    const pane = document.querySelector(".focus-scroll");
    if (pane) pane.scrollTop = 0;
    window.scrollTo(0, 0);
  }
});

// Ett val i Fler val stänger fönstret; själva valet görs av sin vanliga hanterare
document.addEventListener("click", ev => {
  const b = ev.target.closest && ev.target.closest(".fmoresheet .fmrow");
  if (b) focusMore = false;
}, true);

// Flytta en övning till en ny plats i dagens pass. Supersets som berörs bryts, som med pilarna i Ändra ordning.
function moveExTo(d, from, to) {
  if (from === to || from < 0 || to < 0 || from >= d.ex.length || to >= d.ex.length) return;
  const cur = d.ex[focus.idx];
  for (const i of [from - 1, from]) if (d.ex[i]) d.ex[i].ss = false;
  const [x] = d.ex.splice(from, 1);
  d.ex.splice(to, 0, x);
  for (const i of [to - 1, to]) if (d.ex[i]) d.ex[i].ss = false;
  focus.idx = d.ex.indexOf(cur);
}
// Dra en övning i raden överst åt höger eller vänster för att flytta den. Ett tryck väljer övningen som vanligt.
// Som i andra appar: rutan lyfts, de andra glider undan och gör plats, och den hamnar där luckan är när man släpper.
(() => {
  let drag = null, justDragged = false;
  const tiles = () => [...document.querySelectorAll(".fsteps [data-focusgo]")];
  const reset = () => tiles().forEach(t => { t.style.transform = ""; t.style.transition = ""; t.classList.remove("dragging", "making-room"); });
  document.addEventListener("pointerdown", ev => {
    justDragged = false;   // ett nytt tryck är aldrig klicket efter en dragning
    const t = ev.target.closest && ev.target.closest(".fsteps [data-focusgo]");
    if (!t || !focus) return;
    const all = tiles();
    // Platserna som de ser ut innan något flyttas: mitten på varje ruta
    const slots = all.map(el => { const r = el.getBoundingClientRect(); return { el, x: r.left + r.width / 2, y: r.top + r.height / 2, left: r.left, top: r.top }; });
    drag = { el: t, from: all.indexOf(t), idx: +t.dataset.focusgo, slots, x: ev.clientX, y: ev.clientY, on: false, to: all.indexOf(t), id: ev.pointerId };
  });
  document.addEventListener("pointermove", ev => {
    if (!drag || ev.pointerId !== drag.id) return;
    const dx = ev.clientX - drag.x, dy = ev.clientY - drag.y;
    if (!drag.on) {
      if (Math.abs(dx) < 8 || Math.abs(dx) < Math.abs(dy)) return;
      drag.on = true; drag.el.classList.add("dragging");
      try { drag.el.setPointerCapture(ev.pointerId); } catch (e) { /* stöds inte */ }
      drag.slots.forEach(s => { if (s.el !== drag.el) s.el.classList.add("making-room"); });
    }
    ev.preventDefault();
    drag.el.style.transform = `translate(${dx}px, ${dy * 0.25}px) scale(1.06)`;
    // Närmaste plats till fingret (fungerar även när rutorna ligger på två rader)
    const px = drag.slots[drag.from].x + dx, py = drag.slots[drag.from].y + dy;
    let to = 0, best = Infinity;
    drag.slots.forEach((s, k) => { const dd = (s.x - px) ** 2 + ((s.y - py) * 2) ** 2; if (dd < best) { best = dd; to = k; } });
    drag.to = to;
    // De andra glider till grannplatsen och lämnar en lucka där rutan hamnar
    drag.slots.forEach((s, k) => {
      if (k === drag.from) return;
      let target = k;
      if (drag.from < to && k > drag.from && k <= to) target = k - 1;
      else if (drag.from > to && k >= to && k < drag.from) target = k + 1;
      const t = drag.slots[target];
      s.el.style.transform = target === k ? "" : `translate(${t.left - s.left}px, ${t.top - s.top}px)`;
    });
  });
  const end = ev => {
    if (!drag || (ev && ev.pointerId !== drag.id)) return;
    const dd = drag; drag = null;
    if (!dd.on) return;
    justDragged = true; setTimeout(() => { justDragged = false; }, 400);
    const d = focus && dayById(focus.dayId), from = dd.idx, to = from + (dd.to - dd.from);
    if (d && dd.to !== dd.from) {
      // Rutan glider in i luckan och sedan ritas raden om i den nya ordningen
      const t = dd.slots[dd.to], s = dd.slots[dd.from];
      dd.el.style.transition = "transform .14s ease-out";
      dd.el.style.transform = `translate(${t.left - s.left}px, ${t.top - s.top}px)`;
      S.dragLearned = true;
      setTimeout(() => { reset(); moveExTo(d, from, to); save(); render(); }, 150);
    } else reset();
  };
  document.addEventListener("pointerup", end);
  document.addEventListener("pointercancel", end);
  // Klicket efter en dragning ska inte också välja övningen
  document.addEventListener("click", ev => { if (justDragged && ev.target.closest && ev.target.closest(".fsteps")) { ev.stopImmediatePropagation(); ev.preventDefault(); } }, true);
})();

// Raden "Push pågår · 12:34 · Fortsätt" på Hem och Träna medan passet pågår i bakgrunden, som en minispelare
function focusBar() {
  // Hem har redan kortet Fortsätt; raden behövs där man annars inte hittar tillbaka
  if (!focus || editDate || passDone || libCtx || !(["dailys", "kost", "historik"].includes(tab) || (tab === "pass" && focus.suspended && !editing))) return "";
  const d = dayById(focus.dayId);
  if (!d) return "";
  const start = focus.start || Date.now();
  return `<button class="focusbar" data-focusresume aria-label="Fortsätt ${esc(d.name)}"><span class="fbdot" aria-hidden="true"></span>
    <span class="grow"><b>${esc(d.name)} pågår</b> · <span class="ftimer" data-start="${start}">${clockText(Date.now() - start)}</span></span>
    <span class="fbgo">Fortsätt${icon("right", 16)}</span></button>`;
}
document.addEventListener("click", ev => {
  const b = ev.target.closest && ev.target.closest("[data-focusresume]");
  if (!b || !focus) return;
  ev.stopImmediatePropagation();
  tab = "pass"; focus.suspended = false; passOpen = false; chosenDay = null; editing = false; trSheet = null;
  window.scrollTo(0, 0); render();
}, true);
