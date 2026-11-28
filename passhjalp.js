"use strict";
// ---------- Passhjälp ----------
// En förenklad vy som ställer tre frågor (hur länge, var, vad) och sätter ihop ett pass av övningar som går att
// göra med utrustningen. Passet kan startas direkt eller sparas som eget pass. Ingen fråga vid registreringen:
// hjälpen finns när man vill ha den (Träna → Mer). Laddas efter muskelsok.js och före app.js.

const PH_TIME = { 20: [3, 3], 30: [4, 3], 45: [6, 3], 60: [6, 4] };   // minuter: [övningar, set]
const PH_PLACE = { alla: ["Gym", "All utrustning"], hemma: ["Hemma", "Hantlar eller kettlebell"], bw: ["Inga vikter", "Bara kroppsvikt"], maskin: ["Maskiner", "Kabel och maskiner"] };
const PH_FOCUS = {
  hel: ["Hela kroppen", ["lar_fram", "brost", "lats", "lar_bak", "axlar", "mage"]],
  over: ["Överkropp", ["brost", "overrygg", "axlar", "lats", "triceps", "biceps"]],
  ben: ["Ben och säte", ["lar_fram", "lar_bak", "sate", "lar_fram", "vader", "mage"]],
  mage: ["Mage och bål", ["mage", "mage", "landrygg", "mage", "mage", "mage"]],
};
// Kräver räcke eller dipsställning, som sällan finns hemma
const PH_BAR = /chins|pullups|dips|hangande|dodhang/;
let ph = null;   // { step, min, place, focus, picks: [id], skip: [antal byten per plats] }

// Kända övningar först (de som finns i appens färdiga pass), basövningar före isolering på de första platserna
let phRankC = null;
const phRank = () => phRankC || (phRankC = (() => { const r = {}; Object.values(DEFAULT_EX).flat().forEach((id, i) => { const k = id.split("@")[0]; if (!(k in r)) r[k] = i; }); return r; })());
function phCandidates(muscle, place, first) {
  return Object.keys(EX).filter(id => { const e = EX[id];
    return e.cat !== "stretch" && e.cat !== "cardio" && trainsMuscle(id, muscle) && (place === "alla" || fitsGear(id, place) && !PH_BAR.test(id)); })
    .sort((a, b) => (first ? ISOLATION.has(a) - ISOLATION.has(b) : 0) || (phRank()[a] ?? 999) - (phRank()[b] ?? 999) || a.localeCompare(b));
}
function phBuild() {
  const [n] = PH_TIME[ph.min], slots = PH_FOCUS[ph.focus][1].slice(0, n), used = [];
  ph.skip = ph.skip || slots.map(() => 0);
  ph.picks = slots.map((m, i) => {
    const c = phCandidates(m, ph.place, i < 3).filter(id => !used.includes(id));
    const id = c.length ? c[ph.skip[i] % c.length] : null;
    if (id) used.push(id);
    return id;
  });
}
const phSets = () => PH_TIME[ph.min][1];

function phView() {
  const back = ph.step > 1 ? `<button class="backbtn" data-phback>${icon("left", 18)}Tillbaka</button>` : `<button class="backbtn" data-phclose>${icon("left", 18)}Träna</button>`;
  const dots = `<div class="ph-dots">${[1, 2, 3, 4].map(k => `<i class="${k <= ph.step ? "on" : ""}"></i>`).join("")}</div>`;
  const choice = (key, val, title, sub, cur) => `<button class="ph-opt ${cur === val ? "on" : ""}" data-ph${key}="${val}"><b>${title}</b>${sub ? `<small>${sub}</small>` : ""}</button>`;
  let body = "";
  if (ph.step === 1) body = `<h1>Hur lång tid har du?</h1><div class="ph-grid">${Object.keys(PH_TIME).map(m => choice("min", m, `${m} min`, `${PH_TIME[m][0]} övningar`, String(ph.min))).join("")}</div>`;
  else if (ph.step === 2) body = `<h1>Var tränar du?</h1><div class="ph-list">${Object.entries(PH_PLACE).map(([k, [t, s]]) => choice("place", k, t, s, ph.place)).join("")}</div>`;
  else if (ph.step === 3) body = `<h1>Vad vill du träna?</h1><div class="ph-list">${Object.entries(PH_FOCUS).map(([k, [t]]) => choice("focus", k, t, "", ph.focus)).join("")}</div>`;
  else {
    const list = ph.picks.map((id, i) => id ? `<div class="ph-ex"><span class="ph-f">${figure(id)}</span><span class="grow"><b>${esc(EX[id].name)}</b><small>${phSets()} × ${esc(String(EX[id].reps).replace(/-/g, "–"))}</small></span>
        <button class="small ghost" data-phswap="${i}" aria-label="Byt ${esc(EX[id].name)}">${icon("swap", 16)}Byt</button></div>` : "").join("");
    body = `<h1>Ditt pass</h1><p class="muted ph-sum">${ph.min} min · ${PH_PLACE[ph.place][0]} · ${PH_FOCUS[ph.focus][0]}</p>
      <section class="ph-exs">${list || `<p class="muted">Hittade inga övningar. Prova en annan plats.</p>`}</section>
      <button class="primary wide bigbtn" data-phstart>${icon("play", 18)}Starta passet</button>
      <button class="ghost wide ph-save" data-phsave>${icon("plus", 16)}Spara som eget pass</button>`;
  }
  return `<div class="phv">${back}${dots}${body}</div>`;
}
function phOpen() { ph = { step: 1, min: null, place: null, focus: null }; tab = "pass"; window.scrollTo(0, 0); }
function phDay(name) {
  return { type: "full", name, named: true, own: true, gearSet: ph.place === "alla" ? "" : ph.place,
    ex: ph.picks.filter(Boolean).map(id => ({ id, sets: phSets(), reps: EX[id].reps })) };
}

document.addEventListener("click", ev => {
  const t = ev.target.closest && ev.target.closest("[data-phopen],[data-phclose],[data-phback],[data-phmin],[data-phplace],[data-phfocus],[data-phswap],[data-phstart],[data-phsave]");
  if (!t) return;
  ev.stopImmediatePropagation();
  const ds = t.dataset;
  if (ds.phopen !== undefined) { if (typeof trSheet !== "undefined") trSheet = null; phOpen(); }
  else if (ds.phclose !== undefined) ph = null;
  else if (ds.phback !== undefined) ph.step--;
  else if (ds.phmin) { ph.min = +ds.phmin; ph.step = 2; }
  else if (ds.phplace) { ph.place = ds.phplace; ph.step = 3; }
  else if (ds.phfocus) { ph.focus = ds.phfocus; ph.skip = null; phBuild(); ph.step = 4; }
  else if (ds.phswap) { ph.skip[+ds.phswap]++; phBuild(); }
  else if (ds.phstart !== undefined) {
    // Ett tillfälligt pass som skrivs över nästa gång; syns inte bland egna pass
    const L = tpls(), old = L.findIndex(p => p.hjalp), d = Object.assign(phDay(`${PH_FOCUS[ph.focus][0]} · ${ph.min} min`), { id: "tpl-hjalp", hjalp: true });
    if (old >= 0) L[old] = d; else L.push(d);
    ph = null; save(); startFocus(d.id); tab = "pass";
  }
  else if (ds.phsave !== undefined) {
    const name = `${PH_FOCUS[ph.focus][0]} ${ph.min} min`;
    tpls().push(Object.assign(phDay(name), { id: "tpl-" + Date.now().toString(36) }));
    save(); toast(`Sparat som eget pass: ${name}`);
  }
  render(); window.scrollTo(0, 0);
}, true);
// Byter man flik stängs hjälpen
document.addEventListener("click", ev => { if (ph && ev.target.closest && ev.target.closest("#nav [data-tab]")) ph = null; }, true);
