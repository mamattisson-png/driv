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
// Kom igång: rakt in i appen med ett förvalt schema (Push / Pull / Legs, 3 pass) och standardvärden.
// Det man kan ställa in finns som en lista på Hem tills det är gjort eller man döljer den.
document.addEventListener("click", ev => {
  const t = ev.target.closest && ev.target.closest("[data-peek],[data-todohide]");
  if (!t) return;
  ev.stopImmediatePropagation();
  if (t.dataset.todohide !== undefined) S.todo = Object.assign({}, S.todo, { hidden: true });
  else { ensureDraft(); saveSetup(); S.tourAsked = true; S.todo = { schema: false }; onb = 0; }
  save(); render();
}, true);
const todoOn = () => !!(S.todo && !S.todo.hidden);
function todoCard() {
  if (!todoOn()) return "";
  const items = [
    [S.profileSet === true, "Ställ in ditt mål", "Kalorimålet bygger nu på standardvärden", 'data-tab="varden"'],
    ...(sbEnabled ? [[account.step === "in", "Spara dina framsteg", "Skapa ett konto eller logga in", "data-gokonto"]] : []),
  ];
  const done = items.filter(i => i[0]).length;
  if (done === items.length) return "";
  return `<section class="todo"><div class="row between"><span class="klabel accent">Kom igång · ${done} av ${items.length}</span><button class="linkbtn2" data-todohide>Dölj</button></div>
    ${items.map(([ok, t, s, a]) => `<button class="todo-row ${ok ? "ok" : ""}" ${a}><span class="todo-c">${ok ? icon("check", 14) : ""}</span><span class="grow"><b>${t}</b><small>${ok ? "Klart" : s}</small></span>${ok ? "" : icon("right", 18)}</button>`).join("")}</section>`;
}
// Inget förvalt schema: en ny användare väljer själv eller tar hjälp. Kortet står där passet annars står, på Hem och Träna.
const schemaChosen = () => !(S.todo && S.todo.schema === false);
const schemaChoiceCard = () => `<section class="card schemachoice"><span class="klabel accent">Träning</span><h2>Välj ditt schema</h2>
  <p class="muted">Svara på några frågor så föreslår vi ett, eller välj själv.</p>
  <button class="primary wide bigbtn" data-phopen>Hjälp mig välja</button><button class="wide" data-tab="upplagg">Jag väljer själv</button></section>`;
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
