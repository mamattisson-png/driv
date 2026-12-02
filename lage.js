"use strict";
// ---------- Läge: förenklat eller avancerat ----------
// Förenklat gömmer allt extra (dailys, platser, Kort pass, superset, uppvärmning, stretch under vilan, muskelkartan,
// fett och fibrer, recept, vänner …) så att man kommer igång direkt. Inget raderas: allt finns kvar i avancerat läge.
// Nya användare börjar i förenklat läge. Efter 10 klara pass föreslås avancerat en gång, på Hem.
// Själva döljandet sker med simpleMode() i vyerna och med body.enkel i CSS. Laddas före app.js.

const donePasses = () => Object.values(S.log || {}).reduce((n, L) => n + ((L && L.workouts) || []).filter(w => w.done).length, 0);
function modeOffer() {
  if (!simpleMode() || S.modeAsked || donePasses() < 10) return "";
  return `<section class="tour-offer mode-offer"><span class="h3-ic">${icon("idea", 20)}</span><span class="grow"><b>Redo för mer?</b>
    <small>Egna pass, platser, superset och dailys finns i avancerat läge.</small></span>
    <button class="small primary" data-modeset="avancerad">Visa</button><button class="small ghost" data-modelater>Inte nu</button></section>`;
}
document.addEventListener("click", ev => {
  const t = ev.target.closest && ev.target.closest("[data-modeset],[data-modelater]");
  if (!t) return;
  ev.stopImmediatePropagation();
  if (t.dataset.modeset) {
    const was = S.mode;
    S.mode = t.dataset.modeset; S.modeAsked = true; save();
    if (was !== S.mode) toast(S.mode === "enkel" ? "Förenklat läge. Allt finns kvar i avancerat läge." : "Avancerat läge. Byt tillbaka under Inställningar.");
  } else { S.modeAsked = true; save(); }
  render();
}, true);

// ---------- Startsidan i förenklat läge: Hem och Träna i ett ----------
// Ett stort tryck för dagens pass, maten under, och inget annat. "Byt pass" visar de andra passen i schemat.
let enPick = false;
function simpleHome() {
  const t = todaysPass(), d = t.d, w = t.w, m = macros(), e = eaten();
  m.kcal += burnedOn(TODAY);
  const done = !!(w && w.done), started = !done && (t.active || (w && d.ex.some(x => ((w.sets[x.id]) || []).some(z => z && z.ok))));
  const passes = weekSummary(weekStart(TODAY)).passes, goal = weekGoal(weekStart(TODAY));
  const mins = Math.max(5, Math.round(d.ex.reduce((a, x) => a + (+x.sets || 0), 0) * 2.5 / 5) * 5);
  const left = Math.max(0, Math.round(m.kcal - e.kcal));
  const date = cap(new Date().toLocaleDateString("sv-SE", { weekday: "long", day: "numeric", month: "long" }));
  let hero;
  if (t.free) hero = `<div class="en-row"><button class="en-start" data-freegym>${icon("play", 28)}<span><b>Starta ett pass</b><small>Lägg till övningar medan du tränar</small></span></button></div>`;
  else if (isActDay(d)) hero = `<div class="en-row">${actButtons(d, "en-start")}</div>`;
  else if (done) hero = `<button class="en-start done" data-seepass="${d.id}">${icon("check", 28)}<span><b>${esc(d.name)} klart</b><small>Bra jobbat! Tryck för att se passet</small></span></button>`;
  else if (t.rest) hero = `<div class="en-rest"><b>Vilodag</b><small>Nästa pass: ${esc(d.name)}</small><button class="ghost small" data-focusstart="${d.id}">Kör ett pass ändå</button></div>`;
  else hero = `<button class="en-start" data-focusstart="${d.id}">${icon("play", 30)}<span><b>${started ? "Fortsätt" : "Starta"} ${esc(d.name)}</b>
      <small>${d.ex.length} övningar · ca ${mins} min</small></span></button>`;
  const others = !t.free && !done && !started ? S.plan.days.filter(x => x !== d && x.ex && x.ex.length) : [];
  return `<div class="home3 en-hem">
    <header class="homehead"><div class="brand"><img src="icons/icon-192-v2.png" alt=""><div class="ordbild"><span class="wordmark">DRIV</span><span class="slogan">Ditt mål. <em>Ditt driv.</em></span></div></div>
      <span class="row h3-hbtns"><button class="gear avbtn setbtn" data-tab="profil" aria-label="Inställningar">${GEAR_SVG}</button></span></header>
    ${modeOffer()}
    <div class="muted h3-date">${date}</div>
    ${hero}
    ${others.length ? (enPick ? `<div class="en-others" role="group" aria-label="Annat pass">${others.map(x => `<button data-focusstart="${x.id}">${esc(x.name)}</button>`).join("")}</div>`
      : `<button class="linkbtn2 en-switch" data-enpick>Annat pass idag?</button>`) : ""}
    ${goal ? `<p class="muted small en-week">${passes} av ${goal} pass den här veckan</p>` : ""}
    <button class="en-food" data-tab="kost"><span class="grow"><b>Mat</b><small>${tnum(e.kcal)} av ${tnum(m.kcal)} kcal${left ? ` · ${tnum(left)} kvar` : ""}</small></span>
      <span class="en-plus">${icon("plus", 20)}</span></button>
  </div>`;
}
document.addEventListener("click", ev => {
  const t = ev.target.closest && ev.target.closest("[data-enpick]");
  if (!t) return;
  ev.stopImmediatePropagation();
  enPick = true; render();
}, true);
