"use strict";
// ---------- Passhjälp ----------
// Några frågor (mål, dagar, tid, plats, vana) ger ett förslag på ett helt träningsschema. Förslaget öppnas i
// Träningsschema, där det sparas: schemat ändras bara där. Ingen fråga vid registreringen, hjälpen nås från Träna.
// Laddas före app.js; PROGRAMS, makeDays och DEFAULT_WEEKDAYS används först när vyn ritas.

const PH_Q = [
  ["goal", "Vad vill du helst?", [["muskler", "Bygga muskler", "Större och starkare"], ["styrka", "Bli starkare", "Tyngre lyft i basövningarna"],
    ["form", "Komma i form", "Må bra och orka mer"], ["rumpa", "Rumpa och ben", "Extra fokus på säte och lår"]]],
  ["days", "Hur många dagar i veckan kan du träna?", [2, 3, 4, 5, 6].map(n => [n, `${n}`, n === 2 ? "Kom igång" : n >= 5 ? "Mycket" : ""])],
  ["min", "Hur lång tid har du per pass?", [[20, "20 min", "3 övningar"], [30, "30 min", "4 övningar"], [45, "45 min", "5 övningar"], [60, "60+ min", "6 övningar"]]],
  ["place", "Var tränar du?", [["gym", "På gym", "Skivstång, hantlar och maskiner"], ["hemma", "Hemma med hantlar", "Hantlar och en bänk"],
    ["bw", "Utan vikter", "Golvet och en stång att hänga i"]]],
  ["level", "Hur van är du?", [["ny", "Ny eller har haft uppehåll", ""], ["van", "Har tränat ett tag", ""]]],
];
const PH_EX = { 20: 3, 30: 4, 45: 5, 60: 6 };
let ph = null;   // { step, goal, days, min, place, level }

// Vilket program som passar svaren, och varför
function phProgram(a) {
  if (a.place === "bw") return ["cali", "Bara kroppsvikt, så det fungerar var som helst."];
  if (a.place === "hemma") return ["hantlar", "Hela kroppen varje pass med det du har hemma."];
  if (a.goal === "styrka") return a.days <= 3 ? ["styrka5x5", "Få basövningar, tunga set om fem. Det enklaste sättet att bli starkare."]
    : ["styrkelyft", "Knäböj, bänkpress och marklyft får var sin dag."];
  if (a.goal === "rumpa") return a.days <= 2 ? ["overunder", "Med två dagar blir det ett underkroppspass och ett för överkroppen."]
    : ["rumpa", "Säte och baksida lår flera gånger i veckan, plus överkroppen."];
  if (a.goal === "form" || a.level === "ny" && a.days <= 3) return a.days <= 4 ? ["helkropp", "Hela kroppen varje gång: varje muskel tränas flera gånger i veckan."]
    : ["overunder", "Överkropp och underkropp varannan gång, så hinner kroppen återhämta sig."];
  if (a.days <= 2) return ["helkropp", "Med få dagar ger hela kroppen varje gång mest."];
  if (a.days === 4) return ["overunder", "Över- och underkropp två gånger var i veckan."];
  return ["ppl", "Tryck, drag och ben på egna dagar. Klassiskt för att bygga muskler."];
}
function phDays(a, prog) {
  return makeDays(prog, a.days).map(d => d.ex ? { ...d, ex: d.ex.slice(0, PH_EX[a.min]) } : d);
}

function phView() {
  const total = PH_Q.length;
  const back = `<button class="backbtn" ${ph.step > 0 ? "data-phback" : "data-phclose"}>${icon("left", 18)}${ph.step > 0 ? "Tillbaka" : "Träna"}</button>`;
  const dots = `<div class="ph-dots">${PH_Q.map((q, k) => `<i class="${k < ph.step || ph.step >= total ? "on" : k === ph.step ? "on" : ""}"></i>`).join("")}</div>`;
  if (ph.step < total) {
    const [key, q, opts] = PH_Q[ph.step], grid = key === "days" || key === "min";
    return `<div class="phv">${back}${dots}<h1>${q}</h1>
      <div class="${grid ? "ph-grid" : "ph-list"} ${key === "days" ? "ph-days" : ""}">${opts.map(([v, t, s]) =>
        `<button class="ph-opt ${ph[key] === v ? "on" : ""}" data-phans="${v}"><b>${t}</b>${s ? `<small>${s}</small>` : ""}</button>`).join("")}</div></div>`;
  }
  const [prog, why] = phProgram(ph), days = phDays(ph, prog);
  const place = { gym: "Gym", hemma: "Hemma", bw: "Utan vikter" }[ph.place];
  const list = days.map(d => `<div class="ph-ex"><span class="ph-dot">${d.name.slice(0, 1)}</span><span class="grow"><b>${esc(d.name)}</b>
      <small>${esc(d.ex.map(x => EX[x.id].name).join(", "))}</small></span></div>`).join("");
  return `<div class="phv">${back}${dots}<h1>Ditt schema</h1>
    <p class="muted ph-sum">${ph.days} pass i veckan · ${ph.min >= 60 ? "60+" : ph.min} min · ${place}</p>
    <section class="card ph-prog"><b>${esc(PROGRAMS[prog].name)}</b><span class="muted small">${why}</span></section>
    <section class="ph-exs">${list}</section>
    <button class="primary wide bigbtn" data-phuse>Använd schemat</button>
    <p class="muted small ph-note">Du ser det i Träningsschema innan du sparar. ${S.plan && S.plan.days && S.plan.days.length ? "Det ersätter ditt nuvarande schema." : ""}</p></div>`;
}

document.addEventListener("click", ev => {
  const t = ev.target.closest && ev.target.closest("[data-phopen],[data-phclose],[data-phback],[data-phans],[data-phuse]");
  if (!t) return;
  ev.stopImmediatePropagation();
  const ds = t.dataset;
  if (ds.phopen !== undefined) { ph = { step: 0 }; draft = null; if (typeof trSheet !== "undefined") trSheet = null; editing = false; tab = "pass"; }
  else if (ds.phclose !== undefined) ph = null;
  else if (ds.phback !== undefined) ph.step--;
  else if (ds.phans !== undefined) { const key = PH_Q[ph.step][0]; ph[key] = /^\d+$/.test(ds.phans) ? +ds.phans : ds.phans; ph.step++; }
  else if (ds.phuse !== undefined) {
    // Förslaget blir ett utkast i Träningsschema; där sparas det
    const [prog] = phProgram(ph), days = phDays(ph, prog);
    draft = { program: prog, count: days.length, mode: (S.plan && S.plan.mode) || "flex", free: false, motionOnly: false,
      weekdays: DEFAULT_WEEKDAYS[days.length].slice(), days, fromHelp: true };
    ph = null; setupFrom = "pass"; tab = "upplagg";
  }
  render(); window.scrollTo(0, 0);
}, true);
// Byter man flik stängs hjälpen
document.addEventListener("click", ev => { if (ph && ev.target.closest && ev.target.closest("#nav [data-tab]")) ph = null; }, true);
