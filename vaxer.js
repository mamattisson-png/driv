"use strict";
// ---------- Appen växer med användningen ----------
// Första gången visas bara det man behöver för att komma igång: dagens pass och maten. Svitens räknare, platsen,
// Kort pass, dailys och vänner dyker upp när de blir relevanta, och förklaras en gång där de syns.
// Inget döljs för den som redan använder funktionen. Laddas före app.js.

const usedPasses = () => Object.values(S.log || {}).reduce((n, L) => n + ((L && L.workouts) || []).filter(w => w.done).length, 0);
const hasDailys = () => !!((S.daily || []).length || (S.dailyRoutines || []).length || (S.supplements || []).length);
// Platsen visas först när man har bytt plats eller ändrat platserna
const placesUsed = () => !!((S.place && S.place !== "gym") || (S.places && JSON.stringify(S.places) !== JSON.stringify(PLACE_DEFAULT)));
const hasFriends = () => typeof social !== "undefined" && social.friends && social.friends.length > 0;
// En förklaring som visas en gång, där det nya syns
function onceTip(key, title, text) {
  if ((S.seen || {})[key]) return "";
  return `<section class="once-tip"><span class="grow"><b>${title}</b><small>${text}</small></span><button class="small ghost" data-seen="${key}">OK</button></section>`;
}
document.addEventListener("click", ev => {
  const t = ev.target.closest && ev.target.closest("[data-seen]");
  if (!t) return;
  ev.stopImmediatePropagation();
  S.seen = Object.assign({}, S.seen, { [t.dataset.seen]: true }); save(); render();
}, true);
