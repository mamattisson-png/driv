"use strict";
// ---------- Passhjälp ----------
// Några frågor (plats, mål, dagar, tid, vana) ger ett förslag på ett helt träningsschema. Förslaget öppnas i
// Träningsschema, där det sparas: schemat ändras bara där. Ingen fråga vid registreringen, hjälpen nås från Träna.
// Laddas före app.js; PROGRAMS, TYPES, makeDays och DEFAULT_WEEKDAYS används först när vyn ritas.

// [nyckel, fråga, val [värde, rubrik, undertext, ikon], visas bara om]
const PH_Q = [
  ["place", "Var tränar du?", [["gym", "På gym", "Skivstång, hantlar och maskiner", "trana"], ["hemma", "Hemma med hantlar", "Hantlar och en bänk", "hem"],
    ["bw", "Utan vikter", "Golvet, en bänk och gärna en stång", "aktivitet"]]],
  ["goal", "Vad vill du helst?", [["muskler", "Bygga muskler", "Större och starkare", "trana"], ["styrka", "Bli starkare", "Tyngre lyft i basövningarna", "trend"],
    ["form", "Komma i form", "Må bra och orka mer", "flame"], ["rumpa", "Rumpa och ben", "Extra fokus på säte och lår", "vikt"]], a => a.place === "gym"],
  ["days", "Hur många dagar i veckan?", [2, 3, 4, 5, 6].map(n => [n, `${n}`])],
  ["min", "Hur lång tid per pass?", [[20, "20 min", "Kort och effektivt"], [30, "30 min", ""], [45, "45 min", ""], [60, "60+ min", "Gott om tid"]]],
  ["level", "Hur van är du?", [["ny", "Ny eller efter uppehåll", "Lättare övningar att börja med", "idea"], ["van", "Har tränat ett tag", "", "check"]]],
];
const PH_EX = { 20: 3, 30: 4, 45: 5, 60: 6 };
// Utan vikter och ny: lättare varianter av de svåraste kroppsviktsövningarna
const PH_EASY = { pullups: "australiensisk_rodd", chins: "superman", dips: "bankdips", pistol: "utfall", l_sit: "plankan",
  hangande_benlyft: "hollow_hold", diamant_armhavningar: "armhavningar_kna" };
let ph = null;   // { step, place, goal, days, min, level }

const phQs = () => PH_Q.filter(q => !q[3] || q[3](ph));

// Vilket program som passar svaren, och varför
function phProgram(a) {
  if (a.place === "bw") return ["cali", a.level === "ny" ? "Bara kroppsvikt, med lättare varianter att börja med." : "Bara kroppsvikt. Pull-ups och dips kräver en stång."];
  if (a.place === "hemma") return ["hantlar", "Hela kroppen varje pass med hantlar och en bänk."];
  if (a.goal === "styrka") return a.days <= 3 ? ["styrka5x5", "Få basövningar, tunga set om fem. Det enklaste sättet att bli starkare."]
    : ["styrkelyft", "Knäböj, bänkpress och marklyft får var sin dag."];
  if (a.goal === "rumpa") return a.days <= 2 ? ["overunder", "Ett pass för underkroppen och ett för överkroppen."]
    : ["rumpa", "Säte och baksida lår flera gånger i veckan, plus överkroppen."];
  if (a.goal === "form" || a.level === "ny" && a.days <= 3) return a.days <= 4 ? ["helkropp", "Hela kroppen varje gång, så tränas allt flera gånger i veckan."]
    : ["overunder", "Över- och underkropp varannan gång, så hinner kroppen återhämta sig."];
  if (a.days <= 2) return ["helkropp", "Med få dagar ger hela kroppen varje gång mest."];
  if (a.days === 4) return ["overunder", "Över- och underkropp två gånger var i veckan."];
  return ["ppl", "Tryck, drag och ben på egna dagar. Klassiskt för att bygga muskler."];
}
// Fler förslag som också passar svaren: program som är gjorda för så många dagar och går att göra på platsen
const PH_ALT = { gym: ["helkropp", "overunder", "ppl", "styrka5x5", "styrkelyft", "rumpa", "arnold", "split"], hemma: ["cali"], bw: [] };
const PH_WHY = { helkropp: "Hela kroppen varje pass.", overunder: "Överkropp och underkropp varannan gång.", ppl: "Tryck, drag och ben på egna dagar.",
  styrka5x5: "Få basövningar med tunga set om fem.", styrkelyft: "Knäböj, bänkpress och marklyft i fokus.", rumpa: "Extra säte och baksida lår.",
  arnold: "Bröst och rygg, axlar och armar, ben. Mycket volym.", split: "En muskelgrupp per pass.", cali: "Bara kroppsvikt, en stång behövs." };
function phOptions(a) {
  const first = phProgram(a);
  return [first, ...PH_ALT[a.place].filter(p => p !== first[0] && PROGRAMS[p].fit.includes(a.days)).slice(0, 3).map(p => [p, PH_WHY[p]])];
}
const phPick = a => phOptions(a).find(o => o[0] === a.pick) || phOptions(a)[0];
// Passen i förslaget. Ett pass av samma typ i det nuvarande schemat behåller sitt id (och därmed historiken och ett
// påbörjat pass idag); bara övningarna byts.
function phDays(a, prog) {
  const old = ((S.plan && S.plan.days) || []).filter(d => !d.extra && d.ex), used = new Set();
  return makeDays(prog, a.days).map(d => {
    if (!d.ex) return d;
    let ex = d.ex;
    if (a.place === "bw" && a.level === "ny") {
      const seen = new Set();
      ex = ex.map(x => PH_EASY[x.id] && EX[PH_EASY[x.id]] ? exEntry(PH_EASY[x.id]) : x).filter(x => !seen.has(x.id) && seen.add(x.id));
    }
    const prev = old.find(o => o.type === d.type && !used.has(o.id));
    if (prev) used.add(prev.id);
    // Färre övningar än tiden räcker till (t.ex. 5×5): ett set till på varje, högst fem
    const want = PH_EX[a.min], cut = ex.slice(0, want), more = cut.length < want - 1;
    return { ...d, ...(prev ? { id: prev.id } : {}), ex: more ? cut.map(x => ({ ...x, sets: Math.min(5, Math.max(x.sets, (+x.sets || 3) + 1)) })) : cut };
  });
}

function phView() {
  const qs = phQs(), n = qs.length, back = `<button class="backbtn" ${ph.step > 0 ? "data-phback" : "data-phclose"}>${icon("left", 18)}${ph.step > 0 ? "Tillbaka" : "Träningsschema"}</button>`;
  // En jämn stapel i stället för en ruta per fråga: att målfrågan bara finns för gym syns då inte som ett hopp
  const dots = `<div class="ph-bar" aria-hidden="true"><i style="width:${Math.round(100 * Math.min(ph.step + 1, n) / n)}%"></i></div>`;
  if (ph.step < n) {
    const [key, q, opts] = qs[ph.step];
    const body = key === "days"
      ? `<div class="ph-nums">${opts.map(([v, t]) => `<button class="ph-num ${ph[key] === v ? "on" : ""}" data-phans="${v}">${t}</button>`).join("")}</div>
         <p class="muted small ph-hint">Välj hellre färre dagar som du verkligen hinner.</p>`
      : `<div class="${key === "min" ? "ph-grid" : "ph-list"}">${opts.map(([v, t, s, ic]) => `<button class="ph-opt ${ph[key] === v ? "on" : ""}" data-phans="${v}">
          ${ic ? `<span class="ph-ic">${icon(ic, 20)}</span>` : ""}<span class="grow"><b>${t}</b>${s ? `<small>${s}</small>` : ""}</span></button>`).join("")}</div>`;
    return `<div class="phv">${back}${dots}<div class="ph-q"><span class="muted small">${ph.place ? `Fråga ${ph.step + 1} av ${n}` : "Några snabba frågor"}</span><h1>${q}</h1>${body}</div></div>`;
  }
  const opts = phOptions(ph), [prog, why] = phPick(ph), days = phDays(ph, prog), best = prog === opts[0][0];
  const place = { gym: "Gym", hemma: "Hemma", bw: "Utan vikter" }[ph.place];
  const list = days.map(d => `<div class="ph-day"><i class="ph-c" style="background:var(--${TYPES[d.type].color || d.type}, var(--accent))"></i><span class="grow"><b>${esc(d.name)}</b>
      <small>${d.ex.length} övningar · ${esc(d.ex.slice(0, 2).map(x => EX[x.id].name).join(", "))}${d.ex.length > 2 ? " …" : ""}</small></span></div>`).join("");
  return `<div class="phv">${back}${dots}<span class="muted small ph-kick">${best ? "Bäst för dig" : "Annat förslag"}</span><h1>Ditt schema</h1>
    <section class="ph-prog"><b>${esc(PROGRAMS[prog].name)}</b><span class="ph-chips"><span>${ph.days} pass i veckan</span><span>${ph.min >= 60 ? "60+" : ph.min} min</span><span>${place}</span></span>
      <span class="muted small">${why}</span></section>
    <section class="ph-days">${list}</section>
    ${opts.length > 1 ? `<h2 class="ph-h2">Fler förslag</h2><div class="ph-alts">${opts.filter(o => o[0] !== prog).map(([p, w], i) =>
      `<button class="ph-alt" data-phpick="${p}"><span class="grow"><b>${esc(PROGRAMS[p].name)}${p === opts[0][0] ? ` <em>Bäst för dig</em>` : ""}</b><small>${w}</small></span>${icon("right", 18)}</button>`).join("")}</div>` : ""}
    <button class="primary wide bigbtn" data-phuse>Använd ${esc(PROGRAMS[prog].name)}</button>
    <p class="muted small ph-note">Du ser det i Träningsschema innan du sparar.${S.plan && S.plan.days && S.plan.days.length ? " Det ersätter ditt nuvarande schema, men historiken finns kvar." : ""}</p></div>`;
}

document.addEventListener("click", ev => {
  const t = ev.target.closest && ev.target.closest("[data-phopen],[data-phclose],[data-phback],[data-phans],[data-phuse],[data-phpick],[data-phkinds]");
  if (!t) return;
  ev.stopImmediatePropagation();
  const ds = t.dataset;
  if (ds.phopen !== undefined) { ph = { step: 0 }; draft = null; if (typeof trSheet !== "undefined") trSheet = null; editing = false; tab = "pass"; }
  else if (ds.phclose !== undefined) { ph = null; setupFrom = "pass"; tab = "upplagg"; }   // Passhjälp öppnas från Träningsschema
  else if (ds.phback !== undefined) { ph.step--; ph.pick = null; }
  else if (ds.phpick) ph.pick = ds.phpick;
  else if (ds.phkinds !== undefined) { draft.helpKinds = true; render(); return; }
  else if (ds.phans !== undefined) { const key = phQs()[ph.step][0]; ph[key] = /^\d+$/.test(ds.phans) ? +ds.phans : ds.phans; ph.step++; }
  else if (ds.phuse !== undefined) {
    // Förslaget blir ett utkast i Träningsschema; där sparas det
    const [prog] = phPick(ph), days = phDays(ph, prog);
    draft = { program: prog, count: days.length, mode: (S.plan && S.plan.mode) || "flex", free: false, motionOnly: false,
      weekdays: DEFAULT_WEEKDAYS[days.length].slice(), days, fromHelp: true };
    ph = null; setupFrom = "pass"; tab = "upplagg";
  }
  render(); window.scrollTo(0, 0);
}, true);
