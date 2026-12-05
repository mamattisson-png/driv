"use strict";
// ---------- Appguide ----------
// Frivillig rundtur genom det som är svårast att hitta: anpassa dagens pass, valen under passet, mat i fritext och dailys.
// Startas med i-knappen på Hem eller från Inställningar, aldrig av sig själv. Varje steg visar det verkliga elementet
// med en lysande ram och ett kort med en pil som pekar på det. Kan avslutas när som helst.
// Laddas före app.js; render() i app.js ritar rutan och placerar den efter varje ritning.

const day0 = () => (todaysPass().d || S.plan.days[0]).id;
// Bara det som är svårt att upptäcka själv, i så få steg som möjligt. Flikarna förklarar sig själva.
const TOUR_ALL = [
  { tab: "pass", sel: ".tp-acts [data-focusstart]", title: "Välj när du startar",
    text: "När du trycker på Starta väljer du hela eller kort pass, var du tränar eller ett eget pass. Övningarna som inte går byts, och allt gäller bara idag." },
  { tab: "pass", prep: () => startFocus(day0()), sel: "[data-fmore]", title: "Under passet",
    text: "Under ⋯ byter du övning, lägger till uppvärmning eller kör övningar som superset." },
  { tab: "kost", prep: () => openMealEditor(0), sel: "#fname", title: "Logga mat",
    text: "Skriv som du pratar, till exempel ”2 ägg och en banan”. Appen räknar ut resten. Ikonen till höger skannar streckkoder." },
  { tab: "dailys", sel: "[data-rutpage]", title: "Dailys",
    text: "Dailys är små övningar som du bockar av varje dag, till exempel plankan. Här väljer du vilka de ska vara. Du kan också lägga till övningar som bara görs vissa dagar. Guiden hittar du igen under Inställningar." },
];
// Stegen om Dailys hoppas över när Dailys är avstängt
let TOUR = TOUR_ALL;
const tourSteps = () => (TOUR = TOUR_ALL.filter(s => typeof dailysOn !== "function" || dailysOn() || !(s.tab === "dailys" || /fdopen/.test(s.sel))));
let tour = null;   // index i TOUR medan guiden visas

// Gör vyn ren innan ett steg visas, så att rätt element finns, och förbered det steget behöver
function tourPrep(step) {
  if (focus) endFocus();
  editing = false; editSnap = null; exSheet = null; passOpen = false; chosenDay = null;
  if (typeof exLib !== "undefined") exLib = null;
  mealPage = null; foodSheet = null; foodItem = null;
  histDay = null; histView = "kalender"; modal = null;
  if (typeof placeOpen !== "undefined") { placeOpen = null; placesPage = false; placeEdit = null; }
  if (typeof ph !== "undefined") ph = null;
  tab = step.tab;
  if (step.prep) step.prep();
  window.scrollTo(0, 0);
}
function tourView() {
  if (tour == null) return "";
  const s = TOUR[tour], last = tour === TOUR.length - 1;
  return `<div class="tour" role="dialog" aria-label="Appguide"><div class="tour-ring"></div>
    <div class="tour-card"><span class="tour-arrow" aria-hidden="true"></span>
      <div class="row between"><span class="klabel accent">${tour + 1} av ${TOUR.length}</span>
      <button class="small ghost iconbtn" data-tourend aria-label="Avsluta guiden">${icon("close", 18)}</button></div>
      <h2>${s.title}</h2><p>${s.text}</p>
      <div class="row tour-btns">${tour ? `<button class="grow" data-tourprev>Tillbaka</button>` : `<button class="grow ghost" data-tourend>Hoppa över</button>`}
        <button class="primary grow" data-tournext>${last ? "Klar" : "Nästa"}</button></div></div></div>`;
}
// Ramen lyser runt elementet, och kortet pekar på det med en pil: under elementet, eller ovanför om det inte får plats
function positionTour() {
  if (tour == null) return;
  const el = [...document.querySelectorAll(TOUR[tour].sel)].find(e => !e.closest(".tour") && e.getClientRects().length);
  const ring = document.querySelector(".tour-ring"), card = document.querySelector(".tour-card");
  if (!ring || !card) return;
  if (!el) { ring.style.display = "none"; card.className = "tour-card free"; card.style.cssText = "bottom:110px"; return; }
  if (!el.closest("#nav")) el.scrollIntoView({ block: "center" });
  const r = el.getBoundingClientRect(), pad = 5;
  ring.style.cssText = `top:${r.top - pad}px;left:${r.left - pad}px;width:${r.width + pad * 2}px;height:${r.height + pad * 2}px`;
  const ch = card.offsetHeight, cw = card.offsetWidth, below = r.bottom + pad + 14, above = r.top - pad - 14 - ch;
  const down = below + ch < innerHeight - 8 || above < 8;
  card.className = "tour-card " + (down ? "under" : "over");
  const left = card.getBoundingClientRect().left;
  card.style.cssText = `top:${down ? below : above}px;--ax:${Math.max(22, Math.min(cw - 22, r.left + r.width / 2 - left))}px`;
}
document.addEventListener("click", ev => {
  const t = ev.target.closest && ev.target.closest("[data-tourstart],[data-tourskip],[data-tournext],[data-tourprev],[data-tourend]");
  if (!t) return;
  ev.stopImmediatePropagation();
  const ds = t.dataset;
  if (ds.tourstart !== undefined || ds.tourskip !== undefined) { S.tourAsked = true; save(); }
  if (ds.tourskip !== undefined) { render(); return; }
  if (ds.tourstart !== undefined) { tourSteps(); tour = 0; }
  else if (ds.tourprev !== undefined) tour = Math.max(0, tour - 1);
  else if (ds.tournext !== undefined) tour = tour + 1 < TOUR.length ? tour + 1 : null;
  else tour = null;
  if (tour != null) tourPrep(TOUR[tour]); else { tourPrep({ tab: "idag" }); }
  render();
}, true);
document.addEventListener("keydown", ev => { if (tour != null && ev.key === "Escape") { tour = null; tourPrep({ tab: "idag" }); render(); } });
addEventListener("resize", () => positionTour());
