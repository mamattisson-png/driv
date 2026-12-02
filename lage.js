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
