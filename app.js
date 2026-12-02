"use strict";

// ---------- Upplägg ----------
const WD = ["Mån", "Tis", "Ons", "Tors", "Fre", "Lör", "Sön"];
// Passtyper: rubrik, muskler, övningskategorier i väljaren och färg på etiketten
const TYPES = {
  push: { label: "Push", muscles: "Bröst, axlar, triceps", cats: ["push"] },
  pull: { label: "Pull", muscles: "Rygg, baksida axlar, biceps", cats: ["pull"] },
  legs: { label: "Legs", muscles: "Lår, säte, vader", cats: ["legs"] },
  upper: { label: "Överkropp", muscles: "Bröst, rygg, axlar, armar", cats: ["push", "pull"] },
  lower: { label: "Underkropp", muscles: "Lår, säte, vader", cats: ["legs"] },
  full: { label: "Helkropp", muscles: "Hela kroppen", cats: ["legs", "push", "pull"] },
  cpush: { label: "Push", color: "push", muscles: "Bröst, axlar, triceps med kroppsvikt", cats: ["bw"] },
  cpull: { label: "Pull", color: "pull", muscles: "Rygg, biceps, grepp med kroppsvikt", cats: ["bw"] },
  clegs: { label: "Ben & bål", color: "legs", muscles: "Ben, säte och bål med kroppsvikt", cats: ["bw"] },
  cfull: { label: "Helkropp", color: "full", muscles: "Hela kroppen med kroppsvikt", cats: ["bw"] },
  chest: { label: "Bröst", color: "push", muscles: "Bröst, triceps", cats: ["push"] },
  back: { label: "Rygg", color: "pull", muscles: "Rygg, biceps", cats: ["pull"] },
  shoulders: { label: "Axlar", color: "upper", muscles: "Axlar, armar", cats: ["push", "pull"] },
  arms: { label: "Armar", color: "lower", muscles: "Biceps, triceps, underarmar", cats: ["pull", "push"] },
  str5a: { label: "Styrka A", fixedName: true, color: "full", muscles: "Knäböj, bänkpress, rodd", cats: ["legs", "push", "pull"] },
  str5b: { label: "Styrka B", fixedName: true, color: "full", muscles: "Knäböj, militärpress, marklyft", cats: ["legs", "push", "pull"] },
  sq: { label: "Knäböj", color: "legs", muscles: "Knäböj och ben", cats: ["legs"] },
  bp: { label: "Bänkpress", color: "push", muscles: "Bänkpress, bröst, triceps", cats: ["push"] },
  dl: { label: "Marklyft", color: "pull", muscles: "Marklyft, rygg, baksida", cats: ["pull", "legs"] },
  chestback: { label: "Bröst & rygg", color: "push", muscles: "Bröst, rygg", cats: ["push", "pull"] },
  shoulderarms: { label: "Axlar & armar", color: "upper", muscles: "Axlar, biceps, triceps", cats: ["push", "pull"] },
  hfull: { label: "Hantlar", color: "full", muscles: "Hela kroppen med hantlar", cats: ["push", "pull", "legs"] },
  glutes: { label: "Rumpa", color: "lower", muscles: "Säte, baksida lår", cats: ["legs"] },
  custom: { label: "Pass", color: "full", muscles: "Dina egna övningar", cats: ["all"] },
  // Aktivitet i schemat (yoga, löpning …): inga övningar, bara tid och mål (schema.js)
  act: { label: "Motion", color: "act", muscles: "Annan träning", cats: [] },
};
// Program: vilka passtyper som ingår för varje antal pass i veckan
const PROGRAMS = {
  ppl: { name: "Push / Pull / Legs", info: "Tre olika pass som roterar. Klassiskt för att bygga muskler.", days: {
    3: ["push", "pull", "legs"], 4: ["push", "pull", "legs", "upper"],
    5: ["push", "pull", "legs", "upper", "lower"], 6: ["push", "pull", "legs", "push", "pull", "legs"] } },
  helkropp: { name: "Helkropp", info: "Hela kroppen varje pass. Bra när du tränar få dagar.", days: {
    2: ["full", "full"], 3: ["full", "full", "full"], 4: ["full", "full", "full", "full"] } },
  overunder: { name: "Över/Underkropp", info: "Överkropp och underkropp varannan gång.", days: {
    2: ["upper", "lower"], 3: ["upper", "lower", "upper"], 4: ["upper", "lower", "upper", "lower"] } },
  cali: { name: "Calisthenics", info: "Bara kroppsvikt: golvet, en stång och en bänk räcker.", days: {
    3: ["cpush", "cpull", "clegs"], 4: ["cpush", "cpull", "clegs", "cfull"],
    5: ["cpush", "cpull", "clegs", "cpush", "cpull"], 6: ["cpush", "cpull", "clegs", "cpush", "cpull", "clegs"] } },
  split: { name: "Kroppsdelssplit", info: "En muskelgrupp per pass.", days: {
    4: ["chest", "back", "legs", "shoulders"], 5: ["chest", "back", "legs", "shoulders", "arms"] } },
  arnold: { name: "Arnold split", info: "Bröst och rygg, axlar och armar, ben. Mycket volym.", days: {
    3: ["chestback", "shoulderarms", "legs"], 6: ["chestback", "shoulderarms", "legs", "chestback", "shoulderarms", "legs"] } },
  styrka5x5: { name: "Styrka 5×5", info: "Få basövningar med tunga set om 5. Enkelt sätt att bli starkare.", days: {
    3: ["str5a", "str5b", "str5a"] } },
  styrkelyft: { name: "Styrkelyft", info: "Knäböj, bänkpress och marklyft i fokus, med hjälpövningar.", days: {
    3: ["sq", "bp", "dl"], 4: ["sq", "bp", "dl", "upper"] } },
  hantlar: { name: "Hemma med hantlar", info: "Helkropp med bara hantlar och en bänk.", days: {
    2: ["hfull", "hfull"], 3: ["hfull", "hfull", "hfull"], 4: ["hfull", "hfull", "hfull", "hfull"] } },
  rumpa: { name: "Rumpa & ben", info: "Extra fokus på säte och baksida lår, plus ett överkroppspass.", days: {
    3: ["glutes", "upper", "lower"], 4: ["glutes", "upper", "glutes", "lower"] } },
  aktiviteter: { name: "Bara motion", info: "Promenad, löpning, yoga, cykling … utan gymövningar. Du väljer vad och hur länge.", days: {
    1: ["act"], 2: ["act", "act"], 3: ["act", "act", "act"], 4: Array(4).fill("act"), 5: Array(5).fill("act"), 6: Array(6).fill("act"), 7: Array(7).fill("act") } },
  eget: { name: "Eget schema", info: "Bygg helt själv: välj antal pass, döp dem och lägg till dina egna övningar.", days: {
    1: ["custom"], 2: ["custom", "custom"], 3: ["custom", "custom", "custom"], 4: ["custom", "custom", "custom", "custom"],
    5: ["custom", "custom", "custom", "custom", "custom"], 6: ["custom", "custom", "custom", "custom", "custom", "custom"] } },
};
// Alla upplägg går att köra 1–7 pass i veckan. Utöver det upplägget är tänkt för fylls det på med passtyper som passar.
const EXTRA_DAYS = {
  ppl: { 1: ["full"], 2: ["upper", "lower"], 7: ["push", "pull", "legs", "upper", "push", "pull", "legs"] },
  helkropp: { 1: ["full"], 5: Array(5).fill("full"), 6: Array(6).fill("full"), 7: Array(7).fill("full") },
  overunder: { 1: ["full"], 5: ["upper", "lower", "upper", "lower", "upper"], 6: ["upper", "lower", "upper", "lower", "upper", "lower"],
    7: ["upper", "lower", "upper", "lower", "upper", "lower", "full"] },
  cali: { 1: ["cfull"], 2: ["cfull", "cfull"], 7: ["cpush", "cpull", "clegs", "cfull", "cpush", "cpull", "clegs"] },
  split: { 1: ["full"], 2: ["upper", "lower"], 3: ["chestback", "shoulderarms", "legs"],
    6: ["chest", "back", "legs", "shoulders", "arms", "legs"], 7: ["chest", "back", "legs", "shoulders", "arms", "legs", "full"] },
  arnold: { 1: ["full"], 2: ["upper", "lower"], 4: ["chestback", "shoulderarms", "legs", "chestback"],
    5: ["chestback", "shoulderarms", "legs", "chestback", "shoulderarms"],
    7: ["chestback", "shoulderarms", "legs", "chestback", "shoulderarms", "legs", "full"] },
  styrka5x5: { 1: ["str5a"], 2: ["str5a", "str5b"], 4: ["str5a", "str5b", "str5a", "str5b"], 5: ["str5a", "str5b", "str5a", "str5b", "str5a"],
    6: ["str5a", "str5b", "str5a", "str5b", "str5a", "str5b"], 7: ["str5a", "str5b", "str5a", "str5b", "str5a", "str5b", "str5a"] },
  styrkelyft: { 1: ["str5a"], 2: ["str5a", "str5b"], 5: ["sq", "bp", "dl", "upper", "lower"], 6: ["sq", "bp", "dl", "sq", "bp", "dl"],
    7: ["sq", "bp", "dl", "upper", "sq", "bp", "dl"] },
  hantlar: { 1: ["hfull"], 5: Array(5).fill("hfull"), 6: Array(6).fill("hfull"), 7: Array(7).fill("hfull") },
  rumpa: { 1: ["glutes"], 2: ["glutes", "upper"], 5: ["glutes", "upper", "lower", "glutes", "upper"],
    6: ["glutes", "upper", "lower", "glutes", "upper", "lower"], 7: ["glutes", "upper", "lower", "glutes", "upper", "lower", "glutes"] },
  eget: { 7: Array(7).fill("custom") },
};
for (const [id, pr] of Object.entries(PROGRAMS)) {
  // Det antal pass upplägget är gjort för, t.ex. "3–6" eller "3 eller 6"
  const n = pr.fit = Object.keys(pr.days).map(Number);
  pr.best = n.length === 1 ? `${n[0]}` : n[n.length - 1] - n[0] === n.length - 1 ? `${n[0]}–${n[n.length - 1]}` : n.join(" eller ");
  Object.assign(pr.days, EXTRA_DAYS[id]);
}
const DEFAULT_WEEKDAYS = { 1: [0], 2: [0, 3], 3: [0, 2, 4], 4: [0, 1, 3, 4], 5: [0, 1, 2, 3, 4], 6: [0, 1, 2, 3, 4, 5], 7: [0, 1, 2, 3, 4, 5, 6] };
const counts = prog => Object.keys(PROGRAMS[prog].days).map(Number);

// Standardövningar per passtyp; typ2/typ3 används när samma typ återkommer i veckan
const DEFAULT_EX = {
  push: ["bankpress", "lutande_hantelpress", "militarpress", "sidolyft", "dips", "triceps_pushdown"],
  push2: ["sittande_axelpress", "hantelpress", "armhavningar", "sidolyft", "fransk_press"],
  pull: ["marklyft", "chins", "skivstangsrodd", "kabelrodd", "face_pulls", "bicepscurl"],
  pull2: ["latsdrag", "hantelrodd", "face_pulls", "hammercurl"],
  legs: ["knaboj", "rumansk_marklyft", "benpress", "bencurl", "utfall", "vadpress"],
  legs2: ["benpress", "hip_thrust", "benspark", "bencurl", "vadpress"],
  upper: ["bankpress", "skivstangsrodd", "sittande_axelpress", "latsdrag", "bicepscurl", "triceps_pushdown"],
  upper2: ["lutande_hantelpress", "chins", "militarpress", "kabelrodd", "hammercurl", "fransk_press"],
  lower: ["knaboj", "hip_thrust", "benspark", "bencurl", "vadpress"],
  lower2: ["marklyft", "benpress", "utfall", "bencurl", "vadpress"],
  full: ["knaboj", "bankpress", "skivstangsrodd", "militarpress", "rumansk_marklyft"],
  full2: ["marklyft", "lutande_hantelpress", "chins", "utfall", "sidolyft"],
  full3: ["benpress", "hantelpress", "latsdrag", "hip_thrust", "face_pulls"],
  cpush: ["armhavningar", "dips", "pike_pushups", "diamant_armhavningar", "plankan"],
  cpush2: ["pike_pushups", "dips", "armhavningar", "l_sit"],
  cpull: ["pullups", "australiensisk_rodd", "chins", "hangande_benlyft"],
  cpull2: ["chins", "australiensisk_rodd", "pullups", "hollow_hold"],
  clegs: ["bulgarisk", "pistol", "hoppknaboj", "glute_bridge", "hollow_hold"],
  cfull: ["burpees", "pullups", "dips", "bulgarisk", "l_sit"],
  chest: ["bankpress", "lutande_hantelpress", "hantelpress", "dips", "triceps_pushdown", "fransk_press"],
  back: ["marklyft", "chins", "skivstangsrodd", "latsdrag", "kabelrodd", "bicepscurl"],
  shoulders: ["militarpress", "sittande_axelpress", "sidolyft", "face_pulls", "bicepscurl", "triceps_pushdown"],
  arms: ["bicepscurl", "hammercurl", "triceps_pushdown", "fransk_press", "dips"],
  // id@SxR ger egna set × reps
  str5a: ["knaboj@5x5", "bankpress@5x5", "skivstangsrodd@5x5"],
  str5b: ["knaboj@5x5", "militarpress@5x5", "marklyft@1x5"],
  sq: ["knaboj@5x3", "benpress", "utfall", "plankan"],
  bp: ["bankpress@5x3", "lutande_hantelpress", "dips", "triceps_pushdown", "face_pulls"],
  dl: ["marklyft@5x3", "rumansk_marklyft", "chins", "skivstangsrodd", "hangande_benlyft"],
  chestback: ["bankpress", "skivstangsrodd", "lutande_hantelpress", "chins", "dips", "kabelrodd"],
  chestback2: ["hantelpress", "latsdrag", "armhavningar", "hantelrodd", "face_pulls"],
  shoulderarms: ["militarpress", "sidolyft", "face_pulls", "bicepscurl", "fransk_press", "hammercurl"],
  shoulderarms2: ["sittande_axelpress", "sidolyft", "hammercurl", "triceps_pushdown", "bicepscurl"],
  hfull: ["hantelpress", "hantelrodd", "utfall", "sittande_axelpress", "hammercurl", "glute_bridge"],
  hfull2: ["lutande_hantelpress", "hantelrodd", "bulgarisk", "sidolyft", "fransk_press", "armhavningar"],
  hfull3: ["utfall", "armhavningar", "hantelrodd", "sittande_axelpress", "glute_bridge", "hammercurl"],
  glutes: ["hip_thrust", "rumansk_marklyft", "bulgarisk", "utfall", "glute_bridge", "bencurl"],
  glutes2: ["hip_thrust", "knaboj", "bencurl", "bulgarisk", "glute_bridge"],
  custom: [],
};
// Dailys: övningar, löpning eller promenad som bockas av varje dag
// Löpning loggas under Annan träning; den som redan har den som daily behåller den
const DEFAULT_DAILY = ["plankan", "hangande_benlyft", "russian_twist"];
const isRun = id => id === "lop";

// ---------- Kost ----------
// Måltid och andel av dagens kalorier
const MEALS = [["Frukost", 0.25], ["Lunch", 0.30], ["Mellanmål", 0.15], ["Middag", 0.30]];
const ACTIVITY = [
  [1.2, "Stillasittande"], [1.375, "Lätt aktiv (1–3 pass/v)"],
  [1.55, "Aktiv (3–5 pass/v)"], [1.725, "Mycket aktiv (6–7 pass/v)"],
];
const GOALS = { cut: ["Gå ner (−400 kcal)", -400], keep: ["Behålla", 0], bulk: ["Bygga (+250 kcal)", 250] };

// ---------- Lagring ----------
// Testläget har egen data under andra nycklar, så att den riktiga loggen aldrig rörs
const KEY = window.DRIV_TEST ? "driv-test" : "ppl-traning-v2";
const KEY_V1 = window.DRIV_TEST ? "driv-test-v1" : "ppl-traning-v1";

// Lägg till en övning i ett pass eller Dailys, eller byt ut övningen på plats replace. Används av övningsbiblioteket.
function addExercise(target, id, replace, today) {
  // Dag i Dailys: bara den dagen, eller framåt i dagens rutin (eller Varje dag)
  if (String(target).startsWith("dag:")) {
    const date = target.slice(4), L = day(date);
    if (L.dailyDrop) L.dailyDrop = L.dailyDrop.filter(x => x !== id);
    if (today) { const a = L.dailyAdd || (L.dailyAdd = []); if (!a.some(e => e.id === id) && !dailyList(date).some(e => e.id === id)) a.push(exEntry(id)); }
    else { const list = exList(dayTarget(date)); if (!list.some(e => e.id === id)) list.push(exEntry(id)); }
    return;
  }
  const list = exList(target);
  if (replace != null) {
    const orig = list[replace], e = exEntry(id);
    if (orig.ss) e.ss = true;
    list[replace] = e;
    // Bara i dag: det gamla läggs tillbaka i passet när det sparas (eller nästa dag)
    if (today) { const w = workoutFor(dayById(target)); (w.swap = w.swap || []).push({ id: e.id, orig }); }
  }
  else if (!list.some(e => e.id === id)) {
    list.push(exEntry(id));
    // Bara i dag: övningen tas bort ur passet igen nästa dag (eller om passet avbryts). Setten ligger kvar i loggen.
    if (today) { const w = workoutFor(dayById(target)); (w.added = w.added || []).push(id); }
  }
}
function exEntry(spec) {
  const [id, sr] = spec.split("@");
  const e = { id, sets: EX[id].sets, reps: EX[id].reps };
  if (sr) { const [sets, reps] = sr.split("x"); e.sets = +sets; e.reps = reps; }
  return e;
}

// Behåller ett befintligt pass på samma plats om typen är densamma, så att egna övningar finns kvar
function makeDays(prog, count, old = []) {
  const types = PROGRAMS[prog].days[count];
  const seen = {};
  return types.map((type, i) => {
    const round = seen[type] = (seen[type] || 0) + 1;
    const repeated = !TYPES[type].fixedName && types.filter(t => t === type).length > 1;
    const name = TYPES[type].label + (repeated ? " " + "ABCDEFG"[(round - 1) % 7] : "");
    const prev = old[i];
    // Ett pass man själv döpt behåller sitt namn, en aktivitet allt man valt
    if (prev && prev.type === type) return prev.named || type === "act" ? prev : { ...prev, name };
    if (type === "act") return newActDay({ name: ACT_CYCLE[i % ACT_CYCLE.length], min: 30, int: 2 }, false, i);
    const list = DEFAULT_EX[round > 1 && DEFAULT_EX[type + round] ? type + round : type];
    return { id: `d${i + 1}-${type}-${Date.now().toString(36)}`, type, name, ex: list.map(exEntry) };
  });
}

// Passen i programmet byggs om, men pass man lagt till själv (extra) ligger kvar på sin plats
function planDays(prog, count, old = []) {
  const base = makeDays(prog, count, old.filter(d => !d.extra)), out = [];
  let k = 0;
  for (const d of old) if (d.extra) out.push(d); else if (k < base.length) out.push(base[k++]);
  while (k < base.length) out.push(base[k++]);
  return out;
}

function freshState() {
  return {
    v: 2, setupDone: false, mode: "enkel",   // nya användare börjar i förenklat läge
    profile: { sex: "m", age: 30, height: 180, weight: 80, activity: 1.55, goal: "keep" },
    kcalOverride: null,
    meals: [],
    weights: {},           // datum → kg
    learned: {},           // rätter som Claude räknat ut, så att de känns igen nästa gång
    plan: { program: "ppl", count: 3, mode: "flex", weekdays: DEFAULT_WEEKDAYS[3].slice(), days: makeDays("ppl", 3) },
    daily: [],   // Nya användare väljer själva; förslagen (DEFAULT_DAILY) finns ett tryck bort i Dailys
    tpls: [],
    log: {},
  };
}

// v1 hade fasta id:n (push0 …) och dagnamn som typ. Övningarna matchas på namn.
const V1_NAMES = {
  "Bänkpress": "bankpress", "Lutande hantelpress": "lutande_hantelpress", "Militärpress": "militarpress",
  "Sidolyft": "sidolyft", "Dips": "dips", "Triceps pushdown": "triceps_pushdown", "Marklyft": "marklyft",
  "Chins / latsdrag": "chins", "Skivstångsrodd": "skivstangsrodd", "Sittande kabelrodd": "kabelrodd",
  "Face pulls": "face_pulls", "Bicepscurl": "bicepscurl", "Knäböj": "knaboj", "Rumänsk marklyft": "rumansk_marklyft",
  "Benpress": "benpress", "Bencurl": "bencurl", "Utfall": "utfall", "Vadpress": "vadpress",
};
function migrateV1(old) {
  const s = freshState();
  if (old.profile) s.profile = old.profile;
  s.kcalOverride = old.kcalOverride || null;
  const idMap = {};
  for (const d in old.program || {}) for (const ex of old.program[d]) if (V1_NAMES[ex.name]) idMap[ex.id] = V1_NAMES[ex.name];
  for (const [date, L] of Object.entries(old.log || {})) {
    const n = { workouts: [], dailies: {}, food: L.food || [] };
    if (L.workout) {
      const d = s.plan.days.find(x => x.type === L.workout.day);
      const w = { dayId: d ? d.id : "d1", done: !!L.workout.done, sets: {} };
      for (const [k, v] of Object.entries(L.workout.sets || {})) if (idMap[k]) w.sets[idMap[k]] = v;
      n.workouts.push(w);
    }
    const od = L.dailies || {};
    if (od.mage) for (const id of ["plankan", "hangande_benlyft", "russian_twist"]) n.dailies[id] = true;
    if (od.lop) n.dailies.lop = od.lop;
    s.log[date] = n;
  }
  return s;
}

// Äldre data hade dailys som mage/lop/steg; nu är de en lista av övningar
function upgradeDailies(s) {
  if (!s.dailies) return s;
  const old = s.dailies, items = [];
  if (old.mage && old.mage.on) items.push(...(old.mage.ex || []));
  if (old.lop && old.lop.on) items.push(exEntry("lop"));
  if (old.steg && old.steg.on) items.push(exEntry("promenad"));
  s.daily = items;
  delete s.dailies;
  for (const L of Object.values(s.log || {})) {
    const d = L.dailies || (L.dailies = {});
    if (d.mage && typeof d.mage === "object") {
      for (const [id, v] of Object.entries(d.mage)) if (v) d[id] = true;
    }
    delete d.mage;
    if (d.steg) d.promenad = true;
    delete d.steg;
  }
  return s;
}

// Tidigare fick en dag bara ha ett pass (workout); nu är det en lista (workouts)
function upgradeWorkouts(s) {
  for (const L of Object.values(s.log || {})) {
    if ("workout" in L) {
      // En äldre version av appen kan ha loggat i det gamla fältet efter uppgraderingen
      const ws = L.workouts || [], w = L.workout;
      if (w) { const i = ws.findIndex(x => x.dayId === w.dayId); if (i >= 0) ws[i] = w; else ws.push(w); }
      L.workouts = ws;
      delete L.workout;
    }
    if (!L.workouts) L.workouts = [];
  }
  return s;
}
// Äldre mat: uppskattningar ("Lunch (ca 830 kcal)") märks som uppskattningar och tas bort ur
// favoriterna. Fritext som är ett känt livsmedel får mängd (2 st, 150 g) i stället för antal (× 2),
// men bara om den uträknade kcal stämmer med den sparade, så att egna värden aldrig skrivs över.
const isEstName = n => /\(ca \d+ kcal\)$/.test(n || "");
function upgradeFood(s) {
  if (s.favs) s.favs = s.favs.filter(f => !f.est && !isEstName(f.name));
  for (const L of Object.values(s.log || {})) for (const f of L.food || []) {
    if (f.amt || f.est || f.plain) continue;
    if (isEstName(f.name)) { f.est = true; continue; }
    const r = parseFood(f.name), it = r.items.length === 1 && !r.unknown.length && r.items[0];
    if (it && Math.abs(it.kcal - (f.per ? f.per.kcal : f.kcal)) <= 2) {
      const amt = amtFromItem(it);
      amt.n *= f.qty || 1;
      Object.assign(f, { name: it.name, amt });
      delete f.qty; delete f.per;
      applyAmt(f);
    } else f.plain = true;   // prövad: behålls som den är
  }
  return s;
}
// Övningar som fanns dubbelt under två namn: det gamla id:t byts mot det som finns kvar, i pass, dailys och loggen
const EX_SAME = { strg_single_knee: "kna_mot_brost", strg_couch: "strx_couch", strg_toe_wall: "strx_calf_toe_wall" };
function upgradeSame(s) {
  const fix = list => { if (!Array.isArray(list)) return list;
    const out = []; for (const e of list) { if (e && EX_SAME[e.id]) e.id = EX_SAME[e.id]; if (!e || !out.some(x => x.id === e.id)) out.push(e); } return out; };
  for (const d of (s.plan && s.plan.days) || []) d.ex = fix(d.ex);
  for (const t of s.tpls || []) t.ex = fix(t.ex);
  s.daily = fix(s.daily);
  for (const r of s.dailyRoutines || []) r.ex = fix(r.ex);
  for (const L of Object.values(s.log || {})) {
    for (const [o, n] of Object.entries(EX_SAME)) {
      if (L.dailies && o in L.dailies) { if (!(n in L.dailies) || L.dailies[o]) L.dailies[n] = L.dailies[o]; delete L.dailies[o]; }
      for (const w of L.workouts || []) { if (w.sets && w.sets[o]) { w.sets[n] = w.sets[n] || w.sets[o]; delete w.sets[o]; } if (w.warm && w.warm[o]) { w.warm[n] = w.warm[n] || w.warm[o]; delete w.warm[o]; } }
    }
  }
  return s;
}
const normalize = s => upgradeSame(upgradeFood(upgradeWorkouts(upgradeDailies(s))));

function load() {
  try {
    let raw = localStorage.getItem(KEY);
    // Testläget börjar med en kopia av den riktiga datan (schema, historik, dailys), om man inte valt en tom app.
    // Kopian sparas under testnyckeln och synkas aldrig, så den riktiga träningen rörs inte.
    if (!raw && window.DRIV_TEST && localStorage.getItem("driv-test-blank") !== "1") raw = localStorage.getItem("ppl-traning-v2");
    if (raw) {
      const { _localOwner, ...state } = JSON.parse(raw);
      // Den som använt appen innan lägen fanns behåller allt (avancerat läge)
      if (!("mode" in state)) state.mode = "avancerad";
      account.localUid = _localOwner === undefined ? localOwner() : _localOwner;
      return normalize(Object.assign(freshState(), state));
    }
    account.localUid = localOwner();
    const v1 = localStorage.getItem(KEY_V1);
    if (v1) return migrateV1(JSON.parse(v1));
  } catch (e) { /* tom eller blockerad lagring: börja om */ }
  return freshState();
}

let S = load();
function saveLocal() {
  try { localStorage.setItem(KEY, JSON.stringify({ ...S, _localOwner: account.localUid || null })); } catch (e) { /* ignoreras */ }
}
function save() {
  stamp();
  saveLocal();
  clearTimeout(cloud.timer);
  cloud.timer = setTimeout(pushCloud, 600);
}

// ---------- Tidsstämplar för synk ----------
// Varje inställning och varje del av en dag (pass, mat, dailys …) får en tidsstämpel i _t när den
// ändras. Vid synk vinner den nyaste versionen av varje del, så att två enheter inte skriver över
// varandras loggning. Saknas stämpel räknas den som 0, och vid lika vinner kontots version.
const stampSnap = {};
// Varje matpost/pass har egen identitet. Borttagningar sparas som gravstenar så att
// en gammal offlinekopia inte kan återuppliva en post som redan tagits bort.
const listSnap = {};
const syncLists = ["food", "workouts", "acts"];
function stableJson(value) {
  return JSON.stringify(value, (key, v) => v && typeof v === "object" && !Array.isArray(v)
    ? Object.fromEntries(Object.keys(v).sort().map(k => [k, v[k]])) : v);
}
const itemBody = item => { const { _id, _ts, ...body } = item; return stableJson(body); };
function legacyItemId(item, occurrence) {
  const text = itemBody(item);
  let a = 2166136261, b = 5381;
  for (let i = 0; i < text.length; i++) { a = Math.imul(a ^ text.charCodeAt(i), 16777619); b = Math.imul(b, 33) ^ text.charCodeAt(i); }
  return `old-${occurrence}-${(a >>> 0).toString(36)}-${(b >>> 0).toString(36)}`;
}
function listItems(L, key) {
  const seen = new Map();
  return (L[key] || []).map(item => {
    const body = itemBody(item), occurrence = seen.get(body) || 0;
    seen.set(body, occurrence + 1);
    return { ...item, _id: item._id || legacyItemId(item, occurrence),
      _ts: item._ts ?? ((L._t || {})[key] || 0) };
  });
}
function stampList(L, key, prefix, now, initial) {
  const snapKey = prefix + key;
  if (!Array.isArray(L[key]) && !listSnap[snapKey]) return;
  const old = listSnap[snapKey] || {}, next = {};
  const deleted = ((L._deleted || (L._deleted = {}))[key] ||= {});
  const migrated = initial ? listItems(L, key) : null;
  (L[key] || []).forEach((item, i) => {
    if (!item._id) item._id = initial ? migrated[i]._id : crypto.randomUUID();
    const body = itemBody(item);
    if (!initial && (!old[item._id] || old[item._id].body !== body)) item._ts = Math.max(now, (item._ts || 0) + 1, (deleted[item._id] || 0) + 1);
    else item._ts ??= (L._t || {})[key] || 0;
    next[item._id] = { body, ts: item._ts };
  });
  if (!initial) for (const id of Object.keys(old)) if (!(id in next)) deleted[id] = Math.max(now, (deleted[id] || 0) + 1, old[id].ts + 1);
  listSnap[snapKey] = next;
}
function mergeList(a, b, key, out) {
  const deleted = {};
  for (const L of [a, b]) for (const [id, ts] of Object.entries((L._deleted || {})[key] || {})) deleted[id] = Math.max(deleted[id] || 0, ts);
  const items = new Map();
  for (const L of [a, b]) for (const item of listItems(L, key)) {
    const prev = items.get(item._id);
    if (!prev || item._ts >= prev._ts) items.set(item._id, item);
  }
  out[key] = [...items.values()].filter(item => !(item._id in deleted) || item._ts > deleted[item._id]);
  (out._deleted || (out._deleted = {}))[key] = deleted;
}
// En tom dag som bara skapats när appen visades får aldrig vinna över riktig loggning
const isEmpty = v => v == null || v === false || v === "" ||
  (typeof v === "object" && !Object.keys(v).length);
function stampParts(obj, prefix, now, initial) {
  const t = obj._t || (obj._t = {});
  const keys = new Set([...Object.keys(obj), ...Object.keys(t)]);
  keys.delete("_t");
  if (prefix === "s:") keys.delete("log");
  for (const k of keys) {
    const json = String(JSON.stringify(obj[k]));
    const id = prefix + k;
    if (!initial && id in stampSnap && stampSnap[id] !== json) t[k] = now;
    // En ny dag eller ett nytt fält räknas också som en ändring
    else if (!initial && !(id in stampSnap) && !isEmpty(obj[k])) t[k] = now;
    stampSnap[id] = json;
  }
}
function stamp(initial = false) {
  if (initial) {
    for (const key of Object.keys(stampSnap)) delete stampSnap[key];
    for (const key of Object.keys(listSnap)) delete listSnap[key];
  }
  const now = Date.now();
  stampParts(S, "s:", now, initial);
  for (const [date, L] of Object.entries(S.log)) {
    for (const key of syncLists) stampList(L, key, date + ":", now, initial);
    if (L.dailies) {
      L._dailyBase ??= L._dailyT ? 0 : ((L._t || {}).dailies || 0);
      const daily = { ...L.dailies, _t: L._dailyT || Object.fromEntries(Object.keys(L.dailies).map(k => [k, L._dailyBase])) };
      stampParts(daily, date + ":daily:", now, initial);
      L._dailyT = daily._t;
    }
    stampParts(L, date + ":", now, initial);
  }
}
// Väljer del för del den version som ändrats senast. b är kontots version.
function mergeParts(a, b) {
  const ta = a._t || {}, tb = b._t || {}, out = { _t: {} };
  const keys = new Set([...Object.keys(a), ...Object.keys(b), ...Object.keys(ta), ...Object.keys(tb)]);
  keys.delete("_t");
  for (const k of keys) {
    const x = ta[k] || 0, y = tb[k] || 0;
    const src = x > y ? a : y > x ? b : k in b ? b : a;
    if (k in src) out[k] = src[k];
    if ((src === a ? x : y)) out._t[k] = src === a ? x : y;
  }
  if (a.dailies || b.dailies) {
    const keys = new Set([...Object.keys(a.dailies || {}), ...Object.keys(b.dailies || {}), ...Object.keys(a._dailyT || {}), ...Object.keys(b._dailyT || {})]);
    const dailyPart = L => ({ ...L.dailies, _t: Object.fromEntries([...keys].map(k => [k,
      (L._dailyT || {})[k] ?? (Object.prototype.hasOwnProperty.call(L.dailies || {}, k) ? (L._dailyBase ?? ((L._t || {}).dailies || 0)) : undefined)]).filter(([, ts]) => ts !== undefined)) });
    const { _t, ...daily } = mergeParts(dailyPart(a), dailyPart(b));
    out.dailies = daily; out._dailyT = _t;
    out._dailyBase = Math.max(a._dailyBase ?? (ta.dailies || 0), b._dailyBase ?? (tb.dailies || 0));
  }
  for (const key of syncLists) {
    const arrays = [a[key], b[key]].filter(Array.isArray);
    // Äldre primitiva värden (t.ex. gamla importer) använder delens tidsstämpel.
    if (arrays.length && arrays.every(xs => xs.every(x => x && typeof x === "object"))) mergeList(a, b, key, out);
  }
  return out;
}
function mergeLog(a, b) {
  const out = {};
  for (const date of new Set([...Object.keys(a), ...Object.keys(b)]))
    out[date] = a[date] && b[date] ? mergeParts(a[date], b[date]) : a[date] || b[date];
  return out;
}
function mergeState(local, remote) {
  const { log: la, ...sa } = local, { log: lb, ...sb } = remote;
  return normalize(Object.assign(mergeParts(sa, sb), { log: mergeLog(la, lb) }));
}
stamp(true);

// I en publicerad artifact synkas allt till kontots privata databas: ett dokument
// med inställningar och ett per månad med loggen. localStorage är cache och reserv.
const cloud = { col: null, sent: {}, queue: {}, status: "local", timer: 0, sample: null };

function splitDocs(state) {
  const { log, ...settings } = state;
  const docs = { settings };
  for (const [date, entry] of Object.entries(log)) {
    const id = "m-" + date.slice(0, 7);
    (docs[id] = docs[id] || { days: {} }).days[date] = entry;
  }
  return docs;
}
function joinDocs(docs) {
  const s = Object.assign(freshState(), docs.settings || {});
  s.log = {};
  for (const [id, d] of Object.entries(docs)) if (id.startsWith("m-")) Object.assign(s.log, d.days || {});
  return normalize(s);
}

function mergeDoc(id, local, remote) {
  return id === "settings" ? mergeParts(local, remote) : { days: mergeLog(local.days || {}, remote.days || {}) };
}
function applyCloudDoc(id, body) {
  if (id === "settings") {
    const { log, ...cur } = S;
    S = normalize(Object.assign(mergeParts(cur, body), { log }));
  } else {
    const days = upgradeWorkouts({ log: body.days || {} }).log;
    S.log = mergeLog(S.log, days);
  }
}

// Skriver bara dokument som ändrats. Har någon annan enhet ändrat samma dokument sedan sist
// slås deras version ihop med vår först, så att inget skrivs över.
function pushCloud() {
  const col = cloud.col;
  if (!col) return;
  if (cloud.pushing) { cloud.again = true; return; }
  cloud.pushing = pullChanged(col).then(() => writeDocs(col)).catch(() => {
    if (cloud.col === col) { cloud.status = "error"; render(); }
  }).finally(() => {
    cloud.pushing = null;
    if (cloud.again) { cloud.again = false; pushCloud(); }
  });
}
async function pullChanged(col = cloud.col) {
  if (!col || !col.getMany || cloud.col !== col) return;
  const docs = splitDocs(S);
  const ids = Object.keys(docs).filter(id => cloud.sent[id] !== JSON.stringify(docs[id]));
  if (!ids.length) return;
  const rows = await col.getMany(ids);
  if (cloud.col !== col) return;
  let pulled = false;
  for (const d of rows) {
    const json = JSON.stringify(d.data());
    if (cloud.sent[d.id] === json) continue;
    applyCloudDoc(d.id, JSON.parse(json));
    cloud.sent[d.id] = json;
    pulled = true;
  }
  if (pulled) { stamp(true); saveLocal(); render(); }
}
async function writeDocs(col = cloud.col) {
  if (!col || cloud.col !== col) return;
  const docs = splitDocs(S);
  for (const [id, body] of Object.entries(docs)) {
    if (cloud.col !== col) return;
    const json = JSON.stringify(body), prev = cloud.sent[id];
    if (prev === json) continue;
    const saved = await col.doc(id).set(JSON.parse(json), prev === undefined ? undefined : JSON.parse(prev));
    if (cloud.col !== col) return;
    cloud.sent[id] = JSON.stringify(saved || JSON.parse(json));
    if (saved) { applyCloudDoc(id, saved); stamp(true); saveLocal(); render(); }
  }
  // Saknade månader raderas bara om de fortfarande är exakt den lästa versionen.
  for (const id of Object.keys(cloud.sent)) {
    if (cloud.col !== col) return;
    if (docs[id]) continue;
    await col.doc(id).delete(JSON.parse(cloud.sent[id]));
    if (cloud.col === col) delete cloud.sent[id];
  }
  if (cloud.col === col) cloud.status = "cloud";
}

async function connectCloud() {
  if (!window.claude || !window.claude.use) return;
  try {
    const [db, user, sample] = await Promise.all(["db", "user", "sample"].map(n => window.claude.use(n)));
    cloud.sample = sample;
    const uid = user && await user.id();
    if (!db || !uid) return;
    await attachCollection(db.collection("data/users/" + uid), false);
  } catch (e) {
    cloud.status = "error";
  }
  render();
}

// Kopplar appen till ett kontos dokument. Med merge slås det som redan finns på enheten ihop
// med kontot, del för del efter tidsstämpel. Första gången enheten kopplas till kontot vinner
// kontots upplägg, så att en ny telefon inte skriver över det man redan har.
async function attachCollection(col, merge, firstSync = false) {
  cloud.col = col;
  const snap = await col.get();
  if (cloud.col !== col) return;
  cloud.sent = {};
  cloud.status = "cloud";
  if (snap.empty) {
    if (S.setupDone || Object.keys(S.log).length) pushCloud();
    return;
  }
  const docs = {};
  // Snapshots kan vara frysta; kopiera så att appen kan ändra i datan
  for (const d of snap.docs) { const json = JSON.stringify(d.data()); docs[d.id] = JSON.parse(json); cloud.sent[d.id] = json; }
  const remote = joinDocs(docs);
  if (!merge) S = remote;
  else if (firstSync) {
    const log = mergeLog(S.log, remote.log);
    S = normalize(Object.assign(!remote.setupDone && S.setupDone ? { ...S } : remote, { log }));
  } else S = mergeState(S, remote);
  stamp(true);
  saveLocal();
  if (merge) pushCloud();
  if (S.setupDone && tab === "upplagg") { tab = "idag"; draft = null; }
}

// ---------- Påminnelser om dailys ----------
// En kalenderhändelse som upprepas varje dag fungerar på alla telefoner, även när appen är stängd
function reminderIcs(time) {
  const [hh, mm] = time.split(":");
  const stamp = new Date().toISOString().replace(/[-:]/g, "").replace(/\.\d+/, "");
  const start = TODAY.replace(/-/g, "") + "T" + hh + mm + "00";
  const url = location.protocol === "https:" && !window.claude ? location.href.split("#")[0] : "";
  return ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Driv//Dailys//SV", "CALSCALE:GREGORIAN",
    "BEGIN:VEVENT", `UID:driv-dailys-${stamp}@driv`, `DTSTAMP:${stamp}`, `DTSTART:${start}`, "DURATION:PT15M",
    "RRULE:FREQ=DAILY", "SUMMARY:Driv: dags för dina dailys",
    `DESCRIPTION:Bocka av dagens dailys i Driv.${url ? "\\n" + url : ""}`, ...(url ? [`URL:${url}`] : []),
    "BEGIN:VALARM", "ACTION:DISPLAY", "DESCRIPTION:Dags för dina dailys", "TRIGGER:PT0M", "END:VALARM",
    "END:VEVENT", "END:VCALENDAR"].join("\r\n");
}
const dailiesLeft = () => dailyList(TODAY).filter(e => !dailyDone(TODAY, e.id)).length;

// Siffra på appikonen med antal dailys kvar (där systemet stöder det)
function updateBadge() {
  if (!navigator.setAppBadge) return;
  const left = dailiesLeft();
  (left ? navigator.setAppBadge(left) : navigator.clearAppBadge()).catch(() => {});
}

// Notis när appen öppnas efter påminnelsetiden och något är ogjort, högst en gång per dag
async function remindIfDue() {
  const r = S.reminder;
  if (!r || !r.notify || !("Notification" in window) || Notification.permission !== "granted") return;
  const now = new Date(), [hh, mm] = r.time.split(":").map(Number);
  if (!dailysOn() || now.getHours() * 60 + now.getMinutes() < hh * 60 + mm || r.lastNotified === TODAY || !dailiesLeft()) return;
  r.lastNotified = TODAY;
  save();
  const body = `${dailiesLeft()} av ${dailyList(TODAY).length} dailys kvar idag.`;
  const opts = { body, icon: "icons/icon-192-v2.png", tag: "dailys" };
  // Installerade appar visar notiser via service workern; annars en vanlig notis
  try {
    const reg = navigator.serviceWorker && await navigator.serviceWorker.getRegistration();
    if (reg) return await reg.showNotification("Driv: dags för dina dailys", opts);
  } catch (e) { /* ingen service worker här */ }
  try { new Notification("Driv: dags för dina dailys", opts); } catch (e) { /* notiser stöds inte här */ }
}

function reminderCard() {
  const r = S.reminder || { time: "20:00" };
  const canNotify = "Notification" in window && !window.claude;
  const perm = canNotify ? Notification.permission : "denied";
  return `<div class="card"><h2>Påminnelse</h2>
    <div class="row"><label class="field grow">Påminn mig varje dag kl.
      <input type="time" id="remtime" value="${esc(r.time)}"></label>
      <button class="small" data-remcal style="align-self:flex-end">Lägg till i kalendern</button></div>
    <div class="muted small" style="margin-top:6px">Kalendern påminner dig även när appen är stängd.</div>
    ${canNotify ? (perm === "granted"
      ? `<label class="card psw" style="margin-top:10px"><span class="grow">Notis när jag öppnar appen efter den tiden och något är ogjort</span>
          <input type="checkbox" class="switch" data-remnotify ${r.notify ? "checked" : ""}></label>`
      : perm === "default" ? `<button class="small" style="margin-top:10px" data-remperm>Tillåt notiser från Driv</button>`
      : `<div class="muted small" style="margin-top:6px">Notiser är avstängda för Driv i telefonens inställningar.</div>`) : ""}</div>`;
}

// ---------- Datum ----------
function iso(d) {
  const z = n => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}`;
}
const parse = s => new Date(s + "T12:00:00");
const shift = (s, days) => { const d = parse(s); d.setDate(d.getDate() + days); return iso(d); };
const weekdayOf = s => (parse(s).getDay() + 6) % 7;
const weekStart = s => shift(s, -weekdayOf(s));
function weekNo(s) {
  const d = parse(s);
  d.setDate(d.getDate() + 3 - weekdayOf(s));
  const jan4 = new Date(d.getFullYear(), 0, 4);
  return 1 + Math.round(((d - jan4) / 864e5 - 3 + (jan4.getDay() + 6) % 7) / 7);
}
let TODAY = iso(new Date());
// Dagen man loggar för: idag, eller en tidigare dag som öppnats från Historik
let editDate = null;
const logDate = () => editDate || TODAY;
// Appen kan ligga öppen över midnatt; då ska det nya datumet gälla
function refreshToday() {
  const now = iso(new Date());
  if (now === TODAY) return false;
  TODAY = now; chosenDay = null; editing = false; foodSheet = null; foodItem = null; mealPage = null;
  if (focus) endFocus();
  restoreOldSwaps(); save();
  return true;
}

function day(date = logDate()) {
  if (!S.log[date]) S.log[date] = { workouts: [], dailies: {}, food: [] };
  return S.log[date];
}
// En dag kan ha flera pass, men bara ett av varje pass i upplägget
const workoutsOn = date => (S.log[date] && S.log[date].workouts) || [];
// Samma pass kan köras flera gånger samma dag (Kör igen): det senaste gäller
const workoutOn = (date, dayId) => workoutsOn(date).filter(w => w.dayId === dayId).pop() || null;
// Alla set för en övning en dag, från alla pass
const setsOn = (date, exId) => workoutsOn(date).flatMap(w => w.sets[exId] || []);
const exIdsOn = date => workoutsOn(date).flatMap(w => Object.keys(w.sets));
// Passmallar (S.tpls) är pass utanför veckoschemat: samma form som schemats pass, så att fokusläget, loggen och historiken fungerar som vanligt
const tpls = () => S.tpls || (S.tpls = []);
const isTpl = d => !!d && tpls().includes(d);
const dayById = id => S.plan.days.find(d => d.id === id) || tpls().find(d => d.id === id) || (id === "fritt" ? freeDay() : undefined);
// "flex": passen körs i ordning vilka dagar som helst. "fixed": varje pass har en veckodag.
const isFixed = () => S.plan.mode === "fixed";
function scheduledDay(date) {
  if (!isFixed()) return null;
  const i = S.plan.weekdays.indexOf(weekdayOf(date));
  return i >= 0 ? S.plan.days[i] : null;
}
function nextScheduled(from) {
  for (let i = 1; i <= 7; i++) {
    const d = shift(from, i), p = scheduledDay(d);
    if (p) return { date: d, day: p };
  }
  return null;
}
// Passet efter det senast avklarade, oavsett veckodag
function nextInRotation() {
  const dates = Object.keys(S.log).filter(d => d < TODAY && workoutsOn(d).some(w => w.done)).sort();
  // Pass från en mall flyttar inte schemat framåt
  const inPlan = w => w.done && S.plan.days.some(x => x.id === w.dayId);
  const lastDate = dates.filter(d => workoutsOn(d).some(inPlan)).pop();
  const lastW = lastDate ? workoutsOn(lastDate).filter(inPlan).pop() : null;
  const last = lastW ? S.plan.days.findIndex(x => x.id === lastW.dayId) : -1;
  return S.plan.days[(last + 1) % S.plan.days.length];
}
const suggestedDay = () => S.plan.free || !S.plan.days.length ? freeDay() : isFixed() ? (scheduledDay(TODAY) || nextScheduled(TODAY).day) : nextInRotation();
// Text i rubrikbandet bredvid etiketten: passets nummer, och namnet om det inte redan står på etiketten
const passBand = d => isTpl(d) ? `Eget pass · <span class="nocaps">${esc(d.name)}</span>` : `Pass ${S.plan.days.indexOf(d) + 1}${norm(d.name) === norm(TYPES[d.type].label) ? "" : ` · <span class="nocaps">${esc(d.name)}</span>`}`;

// ---------- Kalorier ----------
// Mifflin–St Jeor
const bmr = p => 10 * p.weight + 6.25 * p.height - 5 * p.age + (p.sex === "m" ? 5 : -161);
const tdee = p => Math.round(bmr(p) * p.activity);
function kcalGoal() {
  if (S.kcalOverride) return S.kcalOverride;
  return Math.round((tdee(S.profile) + GOALS[S.profile.goal][1]) / 10) * 10;
}
// Protein 2 g/kg, fett 0,8 g/kg, resten kolhydrater
function macros() {
  const kcal = kcalGoal(), w = S.profile.weight;
  const protein = Math.round(2 * w), fat = Math.round(0.8 * w);
  // Fibrer enligt de nordiska näringsrekommendationerna: minst 25 g för kvinnor och 35 g för män
  return { kcal, protein, fat, carbs: Math.max(0, Math.round((kcal - protein * 4 - fat * 9) / 4)), fiber: S.profile.sex === "f" ? 25 : 35 };
}
// Fett och fibrer finns bara på mat från de vanliga livsmedlen och recept; known räknar hur många som har dem
function eaten(date = logDate()) {
  return (S.log[date] ? S.log[date].food : []).reduce((a, f) => ({ kcal: a.kcal + (+f.kcal || 0), protein: a.protein + (+f.protein || 0),
    fat: a.fat + (+f.fat || 0), fiber: a.fiber + (+f.fiber || 0), known: a.known + (f.fat != null && f.fiber != null ? 1 : 0), n: a.n + 1 }),
    { kcal: 0, protein: 0, fat: 0, fiber: 0, known: 0, n: 0 });
}

// ---------- Veckojämförelse ----------
function weekDates(ws) { return [0, 1, 2, 3, 4, 5, 6].map(i => shift(ws, i)); }
const hasData = s => s && (+s.kg > 0 || +s.reps > 0);

// Bästa set (högst vikt, sedan flest reps), total volym och totala reps för en övning en vecka
function exWeek(exId, ws) {
  let best = null, vol = 0, reps = 0;
  for (const d of weekDates(ws)) {
    for (const s of setsOn(d, exId)) {
      if (!hasData(s)) continue;
      const kg = +s.kg || 0, r = +s.reps || 0;
      vol += kg * r; reps += r;
      if (!best || kg > best.kg || (kg === best.kg && r > best.reps)) best = { kg, reps: r };
    }
  }
  return best && { ...best, vol, totalReps: reps };
}

const fmtNum = n => (Math.round(n * 10) / 10).toString().replace(".", ",");
function deltaBadge(v, unit) {
  if (v === 0) return `<span class="delta same">±0 ${unit}</span>`;
  return `<span class="delta ${v > 0 ? "up" : "down"}">${v > 0 ? "+" : "−"}${fmtNum(Math.abs(v))} ${unit}</span>`;
}
// Jämför mot förra veckan: vikt om övningen körs med vikt, annars reps
// Övningar på tid (plankan, L-sit …) loggas i sekunder i stället för reps
const isTimed = id => /\d\s*s\b|sek/.test(EX[id].reps);
const repUnit = id => isTimed(id) ? "s" : "reps";

// Kroppsviktsövningar jämförs i reps/sekunder, med extra vikt bara om den använts
function exDelta(cur, prev, id) {
  if (!cur || !prev) return "";
  const unit = repUnit(id);
  if (cur.kg || prev.kg) {
    const d = cur.kg - prev.kg;
    return d !== 0 ? deltaBadge(d, "kg") : deltaBadge(cur.reps - prev.reps, unit);
  }
  return EX[id].bw ? deltaBadge(cur.reps - prev.reps, unit) : deltaBadge(cur.totalReps - prev.totalReps, unit);
}
function fmtSet(b, id) {
  if (!b) return "–";
  const r = `${b.reps} ${repUnit(id)}`;
  if (!b.kg) return r;
  return EX[id].bw ? `${r} +${fmtNum(b.kg)} kg` : `${fmtNum(b.kg)} kg × ${b.reps}`;
}

function dailyDone(date, id) {
  const v = S.log[date] && S.log[date].dailies[id];
  return isRun(id) ? !!(v && (v.km || v.min)) : v === true;
}
// Set i Dailys: varje tryck på bocken klarar ett set; den blir klar när alla set är gjorda.
// Påbörjade set sparas som dailies["set:id"], så att de synkas som resten av dagens dailys.
const dailyTotal = id => { const e = dailyList(logDate()).find(x => x.id === id); return Math.max(1, +(e ? e.sets : 1) || 1); };
function dailySetsDone(date, id) {
  if (dailyDone(date, id)) return Infinity;
  return +((S.log[date] && S.log[date].dailies["set:" + id]) || 0);
}
function tickDailySet(id) {
  const L = day(), total = dailyTotal(id);
  if (dailyDone(logDate(), id)) { L.dailies[id] = false; delete L.dailies["set:" + id]; return; }
  const n = (+L.dailies["set:" + id] || 0) + 1;
  if (n >= total) { L.dailies[id] = true; delete L.dailies["set:" + id]; }
  else L.dailies["set:" + id] = n;
}
const allDailiesDone = date => { const L = dailyList(date); return L.length > 0 && L.every(e => dailyDone(date, e.id)); };
// Antal dagar i rad som test(datum) gäller, räknat från idag eller igår
function streakOf(test) {
  const paused = d => typeof pauseOn === "function" && !!pauseOn(d);
  let n = 0, d = test(TODAY) ? TODAY : shift(TODAY, -1);
  // Pausade dagar hoppas över: de räknas inte, men bryter inte sviten
  for (let i = 0; i < 3650 && (test(d) || paused(d)); i++) { if (!paused(d) || test(d)) n++; d = shift(d, -1); }
  return n;
}
function weekSummary(ws) {
  const dates = weekDates(ws);
  const logged = dates.filter(d => S.log[d]);
  const kcalDays = logged.filter(d => eaten(d).kcal > 0);
  return {
    // Sparade pass, och aktiviteter på minst 45 minuter (om de ska räknas)
    passes: logged.reduce((a, d) => a + workoutsOn(d).filter(w => w.done).length + actsOn(d).filter(actCounts).length, 0),
    // Löpning loggas som daily eller som aktivitet
    km: logged.reduce((a, d) => a + (+(S.log[d].dailies.lop || {}).km || 0)
      + [...actsOn(d), ...schedActs(d)].filter(x => x.name === "Löpning").reduce((k, x) => k + (+x.km || 0), 0), 0),
    dailies: dates.filter(allDailiesDone).length,
    kcal: kcalDays.length ? Math.round(kcalDays.reduce((a, d) => a + eaten(d).kcal, 0) / kcalDays.length) : 0,
  };
}

// ---------- Kroppsvikt ----------
const weights = () => S.weights || (S.weights = {});
function weekAvgWeight(ws) {
  const v = weekDates(ws).map(d => weights()[d]).filter(x => x > 0);
  return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null;
}
function latestWeight() {
  const d = Object.keys(weights()).sort().pop();
  return d ? { date: d, kg: weights()[d] } : null;
}
// Om en ändring är bra beror på målet: ner när man vill gå ner, upp när man vill bygga
function weightBadge(diff) {
  const r = Math.round(diff * 10) / 10, goal = S.profile.goal;
  if (!r) return `<span class="delta same">±0 kg</span>`;
  const good = goal === "cut" ? r < 0 : goal === "bulk" ? r > 0 : Math.abs(r) <= 0.5;
  return `<span class="delta ${good ? "up" : "down"}">${r > 0 ? "+" : "−"}${fmtNum(Math.abs(r))} kg</span>`;
}
function logWeight(kg, date = logDate()) {
  if (!(kg > 20 && kg < 400)) return false;
  weights()[date] = Math.round(kg * 10) / 10;
  // Kalorimålet följer den senaste vikten
  S.profile.weight = latestWeight().kg;
  return true;
}
// En vägning i veckan räcker. Från vägningsdagen (Profil) visas rutan tills veckan har en vägning;
// sedan bara veckans vikt och skillnaden mot förra veckan.
let weightEditing = false;
const weighDay = () => S.weighDay ?? 0;
// Raden Vikt på Hem innan veckans vägning: dagen den ska göras, idag, eller att den saknas om dagen har passerat
function weighHint() {
  const wd = weekdayOf(TODAY), d = weighDay();
  return wd < d ? `Väg dig ${WD_LONG[d]}` : wd === d ? "Väg dig idag" : "Inte vägd den här veckan · väg dig idag";
}
// Vikten över vald period: varje vägning (veckosnitt när perioden är lång), med målvikten som streckad linje
let wRange = 56;   // dagar som visas: 28, 56, 182 eller 365
const W_RANGES = [[28, "4 v"], [56, "8 v"], [182, "6 mån"], [365, "År"]];
function weightChart() {
  const from = shift(TODAY, -wRange + 1), days = Object.keys(weights()).filter(d => d >= from && d <= TODAY && weights()[d] > 0).sort();
  if (days.length < 2) return `<div class="muted small">Grafen visas när du vägt dig minst två gånger${wRange < 365 ? " under perioden" : ""}.</div>`;
  const short = d => `${+d.slice(8)} ${MONTHS[+d.slice(5, 7) - 1].slice(0, 3)}`;
  let pts = days.map(d => ({ d, v: weights()[d], tip: `${short(d)} · ${fmtNum(weights()[d])} kg` }));
  if (pts.length > 10) {   // fler än en vägning i veckan: ett snitt per vecka, så att kurvan blir lugn
    const by = {}; for (const p of pts) (by[weekStart(p.d)] = by[weekStart(p.d)] || []).push(p.v);
    pts = Object.keys(by).sort().map(ws => { const v = by[ws].reduce((a, b) => a + b, 0) / by[ws].length; return { d: ws, v, tip: `v.${weekNo(ws)} · ${fmtNum(Math.round(v * 10) / 10)} kg` }; });
  }
  const lab = d => wRange > 120 ? MONTHS[+d.slice(5, 7) - 1].slice(0, 3) : `v.${weekNo(d)}`;
  pts.forEach((p, i) => { if (i === 0 || i === pts.length - 1 || i === Math.round((pts.length - 1) / 2)) p.label = lab(p.d); });
  return areaChart({ pts, goal: S.profile.targetWeight ?? null, unit: "kg", id: "w", aria: `Vikt, ${W_RANGES.find(r => r[0] === wRange)[1]}` });
}

// Sviten: veckor i rad med veckans mål nått (flamman), och veckans dagar med en ikon där man tränat
let iceInfo = false;   // förklaringen av frysningen visas under sviten
document.addEventListener("click", ev => { const b = ev.target.closest && ev.target.closest("[data-iceinfo]"); if (!b) return; ev.stopImmediatePropagation(); iceInfo = !iceInfo; render(); }, true);
const SNOW = `<svg viewBox="0 0 24 24" width="12" height="12" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M12 2v20M3.3 7l17.4 10M3.3 17 20.7 7M9 4l3 3 3-3M9 20l3-3 3 3"/></svg>`;
function streakStrip() {
  const si = typeof streakInfo === "function" ? streakInfo() : { n: 0, frozen: [], left: 0 }, st = si.n, ws = weekStart(TODAY);
  const savedLast = si.frozen.includes(shift(ws, -7));
  const ice = st > 0 ? `<button class="sv-ice ${si.left ? "" : "used"}" data-iceinfo aria-expanded="${iceInfo}" aria-label="${si.left ? "1 frysning kvar den här månaden" : "Månadens frysning är använd"}. Visa förklaring">${SNOW}${si.left}</button>` : "";
  const iceText = iceInfo ? `<p class="sv-info">${SNOW}<span><b>Frysning.</b> Missar du veckans mål räddar en frysning sviten, så att den inte bryts. Du får en per månad och den används automatiskt.
    ${si.left ? "Du har en kvar den här månaden." : "Månadens frysning är redan använd, nästa kommer den 1:a."} Två missade veckor i rad bryter sviten ändå.</span></p>` : "";
  const days = weekDates(ws).map((d, i) => {
    const trained = workoutsOn(d).some(w => w.done) || actsOn(d).length > 0, pz = !trained && typeof pauseOn === "function" && pauseOn(d);
    return `<span class="sv-d ${d === TODAY ? "t" : ""} ${d > TODAY ? "f" : ""} ${pz ? "pz" : ""}"><small>${WD[i][0]}</small><i class="${trained ? "on" : ""}">${trained ? icon("trana", 16) : pz ? icon("paus", 16) : +d.slice(-2)}</i></span>`;
  }).join("");
  return `<section class="sv" aria-label="Din svit: ${st} ${st === 1 ? "vecka" : "veckor"} i rad">
    <div class="sv-f"><svg viewBox="0 0 24 24" width="46" height="46" aria-hidden="true"><path d="M12.5 1.5c.6 3.2 4 5.3 5.2 8.6 1.6 4.4-.9 11.4-5.7 11.4S4.6 18.2 5 14.2c.3-2.6 1.8-4.2 2.9-5.3.1 1.7.8 2.8 1.6 3.3-.3-4.3 1.2-7.6 3-10.7Z" fill="var(--accent-strong)"/><text x="12" y="18.2" text-anchor="middle" class="sv-n">${st}</text></svg><small>${st === 1 ? "Vecka" : "Veckor"}</small>${ice}</div>
    <div class="sv-days">${days}${savedLast ? `<p class="sv-saved">${SNOW}Förra veckan frystes, sviten lever</p>` : ""}</div>${iceText}
    ${st === 0 && weekGoal(ws) > 0 ? `<p class="sv-start">Kör ${weekGoal(ws)} pass den här veckan så tänds flamman.</p>` : ""}</section>`;
}

// ---------- Rendering ----------
const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
// Fyra flikar; Profil nås via kugghjulet uppe till höger
// Dailys kan stängas av helt under Inställningar: då försvinner fliken, kortet på Hem och påminnelserna
// Förenklat läge: bara det man behöver för att komma igång. Inget raderas; allt kommer tillbaka i avancerat läge.
const simpleMode = () => S.mode === "enkel";
const dailysOn = () => !S.noDailys && !simpleMode();
// Förenklat läge: Hem och Träna är samma sida, så Träna och Dailys syns inte i menyn
const navTabs = () => TABS.filter(([id]) => (id !== "dailys" || dailysOn()) && (id !== "pass" || !simpleMode()))
  .map(t => simpleMode() && t[0] === "idag" ? ["idag", "trana", "Träning"] : t);
const TABS = [["idag", "hem", "Hem"], ["pass", "trana", "Träna"], ["dailys", "check", "Dailys"], ["kost", "kost", "Kost"], ["historik", "historik", "Historik"]];
let tab = S.setupDone ? "idag" : "upplagg";
let profBack = "idag";   // fliken man kom från, dit tillbaka-pilen i Profil går
let vikBack = "idag";   // dit tillbaka-pilen på Vikt går
let vannerBack = "idag"; // dit tillbaka-pilen på vänsidan går
let passDone = null;     // { dayId, date } medan skärmen för ett avslutat pass visas
// Ett avslutat pass känns i handen: tre korta och en lång (fungerar på Android, inte på iPhone)
function buzzDone() { try { if (navigator.vibrate) navigator.vibrate([60, 50, 60, 50, 220]); } catch (e) { /* inte tillåtet */ } }
let chosenDay = null;
let editing = false;
let dailyEditing = false;
let progOpen = false;      // programmen visas i Upplägg först när man vill byta
let modal = null;          // { info: exId } eller { pick: lista, replace, cat, q }
let weekOffset = 0;
let draft = null;          // utkast i upplägg-vyn
let confirmReset = false;
let importMsg = "";

const GEAR_SVG = `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 8.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7Z"/><path d="M19.4 15a1.7 1.7 0 0 0 .34 1.87l.06.06-1.87 1.87-.06-.06A1.7 1.7 0 0 0 16 18.4a1.7 1.7 0 0 0-1 1.56V21h-6v-1.04A1.7 1.7 0 0 0 8 18.4a1.7 1.7 0 0 0-1.87.34l-.06.06-1.87-1.87.06-.06A1.7 1.7 0 0 0 4.6 15 1.7 1.7 0 0 0 3 14H2v-4h1a1.7 1.7 0 0 0 1.6-1 1.7 1.7 0 0 0-.34-1.87L4.2 7.07 6.07 5.2l.06.06A1.7 1.7 0 0 0 8 5.6 1.7 1.7 0 0 0 9 4V3h6v1a1.7 1.7 0 0 0 1 1.6 1.7 1.7 0 0 0 1.87-.34l.06-.06 1.87 1.87-.06.06A1.7 1.7 0 0 0 19.4 9 1.7 1.7 0 0 0 21 10h1v4h-1a1.7 1.7 0 0 0-1.6 1Z"/></svg>`;
// Uppmuntran: när sista dailyn bockas i firas det med konfetti och ett peppande besked.
// Jämför med förra ritningen, så att det bara sker när man själv gör klart, inte när appen öppnas.
const allDailysToday = () => { const a = S.supplements || [], ex = dailyList(logDate());
  return ex.length + a.length > 0 && ex.every(e => dailyDone(logDate(), e.id)) && a.every(x => day().dailies["supp:" + x.id]); };
let cheerState = null;   // { date, done } från förra ritningen
let lastCheck = null;   // bocken man senast tryckte på, så att konfettin kommer därifrån
document.addEventListener("click", ev => { const b = ev.target.closest && ev.target.closest("[data-dcheck],[data-suppcheck]"); if (b) lastCheck = b.dataset.dcheck ? `[data-dcheck="${b.dataset.dcheck}"]` : `[data-suppcheck="${b.dataset.suppcheck}"]`; }, true);
function cheerCheck() {
  const date = logDate(), done = allDailysToday();
  const fire = cheerState && cheerState.date === date && !cheerState.done && done;
  cheerState = { date, done };
  if (!fire) return;
  // På Dailys: listan fälls ihop så att sammanfattningen syns, och konfettin kommer ur den stora bocken
  if (tab === "dailys" && typeof dlShowList !== "undefined" && dlShowList) { dlShowList = false; render(); }
  if (tab === "dailys") window.scrollTo(0, 0);
  celebrate();
}
// Litet och på plats: konfetti ur bocken man tryckte på, och ringen överst pulserar en gång
function celebrate() {
  const btn = lastCheck && [...document.querySelectorAll(lastCheck)].find(e => e.getClientRects().length);
  const ring = document.querySelector(".ds-burst") || document.querySelector(".dlx-prog");
  if (ring) ring.classList.add("pulse");
  const big = ring && ring.classList.contains("ds-burst"), at = big ? ring : (btn || ring);
  if (at) {
    const r = at.getBoundingClientRect(), el = document.createElement("div"), n = big ? 48 : 22, far = big ? 70 : 38, spread = big ? 90 : 44;
    el.className = "burst"; el.setAttribute("aria-hidden", "true");
    el.style.cssText = `left:${r.left + r.width / 2}px;top:${r.top + r.height / 2}px`;
    const cols = ["#ff6b1a", "#6fd99a", "#fbbf24", "#5e95ff", "#ff8a47", "#b17cff"];
    el.innerHTML = Array.from({ length: n }, (_, i) => { const a = i / n * Math.PI * 2 + Math.random() * .3, d = far + Math.random() * spread;
      return `<i style="--dx:${(Math.cos(a) * d).toFixed(0)}px;--dy:${(Math.sin(a) * d - 14).toFixed(0)}px;--r:${Math.round(Math.random() * 360)}deg;background:${cols[i % cols.length]};${i % 3 ? "" : "width:6px;height:6px;border-radius:50%;"}"></i>`; }).join("");
    document.body.appendChild(el);
    setTimeout(() => el.remove(), 1200);
  }
  // Alla dailys klara: samma tydliga vibration som när ett pass är klart
  if (big) { buzzDone(); if (typeof track === "function") track("dailys_klara"); } else if (navigator.vibrate) try { navigator.vibrate(30); } catch (e) { /* inte tillåtet */ }
}
function render() {
  if (libCtx && libCtx.tab !== tab) libCtx = null;   // en annan flik lämnar biblioteket
  if (ph && (tab !== "pass" || focus)) ph = null;      // Passhjälp stängs när man lämnar Träna
  const oldFocusScroll = document.querySelector(".focus-scroll");
  if (focus && oldFocusScroll) focus.scrollTop = oldFocusScroll.scrollTop;
  if (TABS.some(([id]) => id === tab)) profBack = tab;
  const nav = document.getElementById("nav");
  // Menyn är tillgänglig även under ett pågående pass.
  const inFocus = tab === "pass" && !!focus && !editing && !editDate && !focus.suspended && !libCtx;   // biblioteket (Byt övning) ska gå att scrolla
  nav.classList.toggle("hidden", tab === "upplagg" || !!passDone || !!actSheet);
  document.body.classList.toggle("onboard", tab === "upplagg" && !S.setupDone);
  document.body.classList.toggle("infocus", inFocus);
  document.body.classList.toggle("enkel", simpleMode());
  if (!dailysOn() && tab === "dailys") tab = "idag";
  nav.innerHTML = navTabs().map(([id, ic, lbl]) =>
    `<button data-tab="${id}" class="${tab === id || (tab === "recept" && id === "kost") ? "on" : ""} ${id === "pass" && focus && !editDate ? "live" : ""}" ${tab === id ? 'aria-current="page"' : ""}>${icon(ic, 22)}${lbl}${id === "pass" && focus && !editDate ? `<i class="navdot" aria-label="Pass pågår"></i>` : ""}</button>`).join("");
  const banner = editDate && (tab === "kost" || (tab === "pass" && focus && !editing))
    ? `<div class="editbar">Du ändrar <b>${dateLabel(editDate)}</b><button class="small" data-editdone>Klar</button></div>` : "";
  // Samma inställningsknapp på alla huvudvyer. Hem har knappen i sin egen header.
  // Kugghjulet ligger på samma plats överallt; under ett pass har fokusvyn egna knappar där
  const gear = tab === "idag" || tab === "profil" || tab === "minprofil" || tab === "upplagg" || tab === "varden" || passDone || inFocus || (tab === "dailys" && dailyClock) || (tab === "pass" && ph) ? "" : `<button class="gear" data-tab="profil" aria-label="Inställningar">${GEAR_SVG}</button>`;
  document.getElementById("app").innerHTML = passDone ? passDoneView()
    : actSheet ? actPage() + tourView()   // Logga motion är en egen sida (aktivitet.js)
    : gear + banner + focusBar() + (libCtx ? muscleView() : VIEWS[tab]()) + (modal ? renderModal() : "") + (sgAdd && EX[sgAdd] ? stretchAddSheet(sgAdd) : "") + tourView();
  if (tab === "recept" && typeof filterRecipes === "function") filterRecipes();
  const focusScroll = document.querySelector(".focus-scroll");
  if (focusScroll && focus) focusScroll.scrollTop = focus.scrollTop || 0;
  afterFocusRender();
  initRulers();
  if (typeof mountGoogleButton === "function") mountGoogleButton();
  if (tour != null) requestAnimationFrame(positionTour);
  updateBadge();
  cheerCheck();
}

// Med reachGood är det bra att nå eller passera målet (protein); annars blir det rött över målet
function bar(value, goal, reachGood = false, extra = "") {
  const pct = goal ? Math.min(100, Math.round(value / goal * 100)) : 0;
  const cls = reachGood ? (goal && value >= goal ? "ok" : "") : value > goal * 1.05 ? "over" : "";
  return `<div class="bar ${cls} ${extra}"><div style="width:${pct}%"></div></div>`;
}
const thumb = (id, cls = "") => `<button class="thumb ${cls}" data-info="${id}" aria-label="Visa ${esc(EX[id].name)}">${figure(id)}</button>`;
const tag = t => `<span class="tag ${TYPES[t].color || t}">${TYPES[t].label}</span>`;

function currentPassDay() {
  const L = S.log[TODAY];
  const todays = workoutsOn(logDate());
  const id = (focus && !editDate && !focus.suspended && focus.dayId) || chosenDay || (todays.length ? todays[todays.length - 1].dayId : suggestedDay().id);
  return dayById(id) || S.plan.days[0] || freeDay();
}

// Schemat: kommande dagar med fasta veckodagar, annars passen i tur och ordning
// Dagens dailys som en kort lista att bocka av, direkt på Idag
// Dailys: separat tidsstyrd övning med automatisk vila (testfunktion).
let dailyClock = null;
let dailyClockTick = null;
function dailySeconds(e) {
  const m = String(e.reps || "").match(/(\d+)\s*(?:sek|s\b)/i);
  return m ? Math.max(5, Math.min(1800, +m[1])) : 45;
}
function dailyClockView() {
  if (!dailyClock) return "";
  const c = dailyClock, e = dailyList().find(x => x.id === c.id) || (EX[c.id] && { id: c.id, sets: EX[c.id].sets, reps: EX[c.id].reps });
  if (!e) return "";
  const left = c.paused ? Math.ceil(c.remaining / 1000) : Math.max(0, Math.ceil((c.end - Date.now()) / 1000));
  const fmt = n => String(Math.floor(n/60)).padStart(2,"0")+":"+String(n%60).padStart(2,"0");
  const rest = c.phase === "rest", done = c.phase === "done", reps = !c.timed && c.phase === "work";
  return `<div class="daily-focus" role="region" aria-label="Daily timer">
    <div class="daily-focus-top"><span>${esc(EX[c.id]?.name || "Daily")}</span><button class="ghost small" data-dclockstop aria-label="Stäng timer">✕</button></div>
    <div class="daily-focus-figure">${figure(c.id)}</div><div class="daily-focus-label">${done ? "Övningen klar!" : rest ? "Vila inför nästa set" : reps ? "Repetitioner" : "Träning pågår"}</div>
    <div class="daily-focus-sets">${done ? "Alla set klara" : `Set ${c.set} av ${c.total}`}</div>
    <div class="daily-focus-ring ${rest ? "daily-rest-ring" : ""} ${reps ? "daily-reps-ring" : ""} ${done ? "complete" : ""}">
      ${done ? `<span class="daily-focus-check">✓</span>` : reps ? `<span>${esc(c.reps || "Set")} <small class="daily-reps-unit">reps</small></span>` : `<span id="daily-clock-time">${fmt(left)}</span>`}
    </div>
    <div class="daily-focus-caption">${done ? "Bra jobbat!" : rest ? "Nästa set startar automatiskt" : c.timed ? `${c.work} sekunder · ${c.total} set` : `Ingen nedräkning – tryck Set klart när du är färdig`}</div>
    <div class="daily-focus-actions">${done ? `<button data-dclockstop>Stäng</button>` : `${reps ? "" : `<button class="ghost" data-dclockpause>${c.paused ? "▶ Fortsätt" : "Ⅱ Pausa"}</button>`}<button class="ghost" data-dclockskip>${rest ? "Starta nästa set" : c.timed ? "Hoppa över" : "✓ Set klart"}</button>`}</div>
  </div>`;
}
function dailyClockSound() {
  try {
    const A = window.AudioContext || window.webkitAudioContext;
    if (!A) return;
    const ctx = new A(), osc = ctx.createOscillator(), gain = ctx.createGain();
    osc.connect(gain); gain.connect(ctx.destination);
    osc.frequency.value = 880; gain.gain.value = 0.12;
    osc.start(); osc.stop(ctx.currentTime + 0.18);
    osc.onended = () => ctx.close();
  } catch (_) {}
}
function dailyClockAdvance() {
  if (!dailyClock) return;
  const c = dailyClock;
  dailyClockSound();
  if (c.phase === "work") {
    if (c.set >= c.total) {
      if (dailyList().some(x => x.id === c.id)) { day().dailies[c.id] = true; delete day().dailies["set:" + c.id]; }
      c.phase = "done"; clearInterval(dailyClockTick); dailyClockTick = null;
      save(); render(); return;
    }
    if (dailyList().some(x => x.id === c.id) && !dailyDone(logDate(), c.id)) day().dailies["set:" + c.id] = Math.max(c.set, +day().dailies["set:" + c.id] || 0);
    save();
    c.phase = "rest"; c.paused = false; c.end = Date.now() + c.rest * 1000;
  } else {
    c.phase = "work"; c.set++; c.paused = false; c.end = Date.now() + c.work * 1000;
  }
  render();
}
function dailyClockRefresh() {
  if (!dailyClock || dailyClock.paused || dailyClock.phase === "done" || (dailyClock.phase === "work" && !dailyClock.timed)) return;
  if (Date.now() >= dailyClock.end) { dailyClockAdvance(); return; }
  const el = document.getElementById("daily-clock-time");
  if (el) {
    const n = Math.max(0, Math.ceil((dailyClock.end - Date.now()) / 1000));
    el.textContent = String(Math.floor(n/60)).padStart(2,"0")+":"+String(n%60).padStart(2,"0");
  }
}
let supplementEditing = null;
function supplementForm() {
  const a = S.supplements || [];
  return supplementEditing !== null ? (() => { const old = a[supplementEditing] || {}; return `<form id="supplement-form" class="supplement-form"><h3>${supplementEditing < 0 ? "Lägg till kosttillskott" : "Redigera kosttillskott"}</h3><label>Namn<input name="name" required maxlength="80" placeholder="T.ex. Kreatin" value="${esc(old.name || "")}"></label><label>Ikon<select name="icon"><option value="◇" ${!old.icon || old.icon==="◇"?"selected":""}>◇ Standard</option><option value="◈" ${old.icon==="◈"?"selected":""}>◈ Kapsel</option><option value="✦" ${old.icon==="✦"?"selected":""}>✦ Vitamin</option><option value="●" ${old.icon==="●"?"selected":""}>● Tablett</option><option value="♡" ${old.icon==="♡"?"selected":""}>♡ Hälsa</option></select></label><label>Dosering<input name="dose" maxlength="60" placeholder="T.ex. 5 g" value="${esc(old.dose || "")}"></label><label>Anteckning (valfri)<textarea name="note" rows="2" maxlength="300" placeholder="T.ex. tillsammans med frukost">${esc(old.note || "")}</textarea></label><div class="row">${supplementEditing >= 0 ? `<button type="button" class="ghost dangerbtn" data-suppdel="${supplementEditing}">Ta bort</button>` : ""}<button type="button" class="ghost" data-suppcancel>Avbryt</button><button type="submit">Spara</button></div></form>`; })() : "";
}
function supplementsCard() {
  const a = S.supplements || [];
  const rows = a.map((x,i) => {
    const ok = day().dailies["supp:"+x.id] === true;
    return `<div class="daily ${ok ? "ok" : ""}"><div class="dailys-suppicon">${esc(x.icon || "◇")}</div><div class="grow"><b>${esc(x.name)}</b><span class="muted small">${esc(x.dose || "")}</span>${x.note ? `<div class="muted small" style="margin-top:4px">${esc(x.note)}</div>` : ""}</div><button class="done-btn big ${ok ? "on" : ""}" data-suppcheck="${esc(x.id)}" aria-label="Markera ${esc(x.name)} som taget">${icon("check",18)}</button></div>`;
  }).join("");
  return `<section class="card dailies" aria-label="Kosttillskott"><div class="dhead"><h2>Kosttillskott</h2><span class="muted small">${a.filter(x=>day().dailies["supp:"+x.id]).length} av ${a.length} tagna</span></div>${rows}</section>`;
}
document.addEventListener("click", ev => {
  const t = ev.target.closest?.("[data-dclockstart],[data-dclockpause],[data-dclockskip],[data-dclockstop],[data-suppadd],[data-suppedit],[data-suppcheck],[data-suppcancel],[data-suppdel]");
  if (!t) return;
  ev.stopImmediatePropagation();
  const d = t.dataset;
  if (d.dclockstart) {
    const e = dailyList().find(x => x.id === d.dclockstart) || (EX[d.dclockstart] && { id: d.dclockstart, sets: EX[d.dclockstart].sets, reps: EX[d.dclockstart].reps }); if (!e) return;
    const timed = /\d+\s*(?:sek|s)\b/i.test(e.reps || "");
    const work = dailySeconds(e);
    dailyClock = {id:e.id,work,timed,reps:e.reps||"",rest:30,total:Math.max(1,+e.sets||1),set:Math.min(Math.max(1,+e.sets||1),(+((S.log[logDate()]||{dailies:{}}).dailies["set:"+e.id])||0)+1),phase:"work",end:Date.now()+work*1000,paused:false};
    clearInterval(dailyClockTick); dailyClockTick = setInterval(dailyClockRefresh,250);
  } else if (d.dclockpause !== undefined && dailyClock) {
    if (dailyClock.paused) {dailyClock.end = Date.now()+dailyClock.remaining;dailyClock.paused=false;}
    else {dailyClock.remaining=Math.max(0,dailyClock.end-Date.now());dailyClock.paused=true;}
  } else if (d.dclockskip !== undefined) dailyClockAdvance();
  else if (d.dclockstop !== undefined) {dailyClock=null;clearInterval(dailyClockTick);dailyClockTick=null;}
  else if (d.suppcheck) day().dailies["supp:"+d.suppcheck] = !day().dailies["supp:"+d.suppcheck];
  else if (d.suppcancel !== undefined) supplementEditing = null;
  else if (d.suppdel !== undefined) { const a = S.supplements || [], x = a[+d.suppdel]; if (x) { a.splice(+d.suppdel, 1); toast(`${x.name} är borttaget`); } supplementEditing = null; }
  else if (d.suppadd !== undefined || d.suppedit !== undefined) supplementEditing = d.suppedit !== undefined ? +d.suppedit : -1;
  save();render();
}, true);

document.addEventListener("submit", ev => {
  if (ev.target.id !== "supplement-form") return;
  ev.preventDefault(); ev.stopImmediatePropagation();
  const f = new FormData(ev.target), name = String(f.get("name") || "").trim();
  if (!name || supplementEditing === null) return;
  const a = S.supplements || (S.supplements=[]), i = supplementEditing;
  const item = {id:i >= 0 ? a[i].id : "s"+Date.now(),name,icon:String(f.get("icon")||"◇"),dose:String(f.get("dose")||"").trim(),note:String(f.get("note")||"").trim()};
  if (i >= 0) a[i] = item; else a.push(item);
  supplementEditing = null; save(); render();
}, true);

function dailiesCard(inPass, banded) {
  const date = logDate(), L = day(date), list = dailyList(date), n = list.length;
  if (dailyEditing === true) return `<div class="card"><div class="row between"><h2>Redigera dailys</h2><button class="small ghost" data-dedit>Klar</button></div>
    ${exRows("daily", S.daily, true)}
    </div>`;
  if (!n) return `<div class="card"><h2>Dailys</h2><div class="muted">Det du vill göra varje dag, till exempel plankan eller hängande benlyft.</div>
    <div class="muted small" style="margin-top:8px">Ställ in dem under Dailys → Ändra mina dailys.</div></div>`;
  const done = list.filter(e => dailyDone(date, e.id)).length, st = streakOf(allDailiesDone);
  const rows = list.map(e => {
    const id = e.id, ok = dailyDone(date, id), its = streakOf(d => dailyDone(d, id)), v = L.dailies[id] || {};
    const sub = isRun(id) ? "" : EX[id].cat === "cardio" ? esc(e.reps || "") : `${e.sets} × ${esc(e.reps)}`;
    const check = `${icon("check", 18)}`;
    const ctl = isRun(id)
      ? `<label class="runf"><input class="run" type="number" inputmode="decimal" step="0.1" min="0" value="${v.km || ""}" data-run="${id}" data-f="km" aria-label="Kilometer"><span>km</span></label>
         <label class="runf"><input class="run" type="number" inputmode="numeric" min="0" value="${v.min || ""}" data-run="${id}" data-f="min" aria-label="Minuter"><span>min</span></label>
         <button class="done-btn big ${ok ? "on" : ""}" data-runcheck="${id}" aria-pressed="${ok}" aria-label="${esc(EX[id].name)}: ${ok ? "klar" : "fyll i km eller minuter"}">${check}</button>`
      : `<button class="done-btn big ${ok ? "on" : ""}" data-dcheck="${id}" aria-pressed="${ok}" aria-label="${esc(EX[id].name)} klar">${check}</button>`;
    return `<div class="daily ${ok ? "ok" : ""}">${thumb(id, "dt")}<div class="grow"><b>${esc(EX[id].name)}</b>
      ${sub ? `<span class="muted small">${sub}</span>` : ""}</div>${its > 1 ? `<span class="muted small streak">${its} dagar i rad</span>` : ""}${!ok && !isRun(id) ? `<button class="ghost small" data-dclockstart="${id}" aria-label="Starta ${esc(EX[id].name)}">▶ Starta</button>` : ""}${ctl}</div>`;
  }).join("");
  // Rubriken: antal klara, och ett tryck öppnar Redigera dailys (inte under passet)
  const head = `<div class="dhead"><h2>Dailys${st > 1 ? `<span class="muted small"> · alla ${st} dagar i rad</span>` : ""}</h2>
    ${inPass ? `<span class="muted small">${done} av ${n} klara</span>` : `<button class="ghost small" data-dedit aria-label="Redigera dailys, ${done} av ${n} klara">${done} av ${n} klara${icon("right", 16)}</button>`}</div>`;
  return `${dailyClock ? dailyClockView() : `<section class="card dailies" aria-label="Dailys">${head}${rows}</section>${inPass ? "" : supplementsCard()}`}`;
}

// Alla pass som knappar; används på Idag och under Pass
function dayPicker(selected) {
  return `<div class="daypick" role="tablist" aria-label="Välj pass" style="grid-template-columns:repeat(${S.plan.days.length <= 4 ? S.plan.days.length : Math.ceil(S.plan.days.length / 2)},minmax(0,1fr))">${S.plan.days.map((k, i) =>
    `<button role="tab" data-pick="${k.id}" class="${k.id === selected ? "on" : ""}" aria-selected="${k.id === selected}" aria-pressed="${k.id === selected}"><b>${esc(TYPES[k.type] && k.type !== "custom" ? TYPES[k.type].label : k.name)}</b><span>${isFixed() ? WD[S.plan.weekdays[i]] : `Pass ${i + 1}`}</span></button>`).join("")}</div>`;
}

const VIEWS = {
  upplagg() {
    if (S.setupDone) return upplaggView();
    if (welcomeLogin && sbEnabled && account.step !== "in") return loginView();
    if (account.step === "in" && !onb && !welcomeAgain) onb = 1;
    return onb ? onbView() : welcomeView();
  },

  dailys() {
    if (dailyClock) return `<div class="dlx">${dailyClockView()}</div>`;
    if (rutPage) return rutinerView();
    return dailysPage();
  },
  stretchguide() { return muscleView(); },
  varden() { return vardenView(); },
  statistik() { return statsView(); },
  rekord() { return rekordView(); },
  manad() { return monthPage(); },
  vagning() {
    const back = { pass: "Träna", dailys: "Dailys", kost: "Kost", historik: "Historik", profil: "Inställningar", varden: "Dina värden" }[vikBack] || "Hem";
    const days = Object.keys(weights()).sort().reverse(), last = latestWeight();
    // Förändringen de senaste åtta veckorna; grön när den går åt det håll målet säger
    const old = days.filter(d => d >= shift(TODAY, -wRange)).pop(), diff = last && old && old !== last.date ? Math.round((last.kg - weights()[old]) * 10) / 10 : null;
    const tw = S.profile.targetWeight, goal = S.profile.goal;
    // Grön när vikten rört sig mot målvikten (eller åt det håll målet säger, utan målvikt)
    const good = diff != null && (tw != null ? Math.abs(last.kg - tw) < Math.abs(weights()[old] - tw) : goal === "cut" ? diff < 0 : goal === "bulk" ? diff > 0 : Math.abs(diff) <= 0.5);
    const weeks = old ? Math.max(1, Math.round(rutDays(old, last.date) / 7)) : 0;
    return `<div class="weigh-page"><button class="backbtn" data-tab="${vikBack}">${icon("left", 18)}${back}</button><h1>Vikt</h1>
      <p class="muted vk-sub">Väg dig ${WD_LONG[weighDay()]}ar</p>
      <section class="card vk-hero">${last ? `<span class="klabel">Senast · ${dateLabel(last.date)}</span>
        <div class="vk-now"><b>${fmtNum(last.kg)}</b><span>kg</span></div>
        ${diff ? `<span class="vk-bdg ${good ? "ok" : "warn"}">${diff < 0 ? "↓" : "↑"} ${fmtNum(Math.abs(diff))} kg på ${weeks} ${weeks === 1 ? "vecka" : "veckor"}${tw != null && good ? " · mot målet" : ""}</span>` : ""}
        ${tw != null ? `<span class="muted small">${Math.abs(last.kg - tw) < 0.05 ? "Du är på din målvikt" : `${fmtNum(Math.round(Math.abs(last.kg - tw) * 10) / 10)} kg kvar till ${fmtNum(tw)} kg`}</span>` : ""}
        <div class="ch-rng" role="radiogroup" aria-label="Period">${W_RANGES.map(([d, l]) => `<button role="radio" data-wrange="${d}" class="${wRange === d ? "on" : ""}" aria-checked="${wRange === d}">${l}</button>`).join("")}</div>
        <div class="vk-chart">${weightChart()}</div>
        <div class="ch-note muted small">Tryck eller dra i grafen för att se en vägning.</div>` : `<span class="klabel">Ingen vägning än</span><div class="muted small">Väg dig nedan, så syns utvecklingen här.</div>`}</section>
      <div class="row between vk-dayrow"><span class="klabel">${wDay() === TODAY ? "Väg dig idag" : weights()[wDay()] ? "Rätta vägningen" : "Väg in i efterhand"}</span>
        <label class="vk-date">${wDay() === TODAY ? "Idag" : cap(dateLabel(wDay()))}${icon("down", 14)}<input type="date" data-wdatein max="${TODAY}" value="${wDay()}" aria-label="Välj dag"></label></div>
      ${ruler("wlog")}
      <button class="primary wide bigbtn vk-save" data-wsave data-wdate="${wDay()}">Spara vägning${wDay() === TODAY ? "" : ` för ${shortDate(wDay())}`}</button>
      ${bmiCard(Object.assign({}, S.profile, { weight: rulGet("wlog") }))}
      ${days.length ? `<div class="klabel sechead">Senaste vägningarna</div><div class="vk-hist">${days.slice(0, 8).map(d => `<button class="${d === wDay() ? "on" : ""}" data-wpick="${d}" aria-label="Rätta ${dateLabel(d)}"><small>${shortDate(d)}</small><b>${fmtNum(weights()[d])} kg</b></button>`).join("")}</div>` : ""}
      <div class="klabel sechead">Vägning</div>
      <section class="card">
        <div class="row between vk-target"><span><b>Målvikt</b><span class="muted small">${S.profile.targetWeight != null ? "Visas som streckad linje i grafen" : "Ingen vald"}</span></span>
          ${S.profile.targetWeight != null ? `<span class="ux-stp"><button data-wtarget="-0.5" aria-label="Lägre målvikt">${icon("minus", 16)}</button><b>${fmtNum(S.profile.targetWeight)}</b><button data-wtarget="0.5" aria-label="Högre målvikt">${icon("plus", 16)}</button></span>`
            : `<button class="small" data-wtarget="set">Sätt målvikt</button>`}</div>
        ${S.profile.targetWeight != null ? `<button class="link small vk-tclear" data-wtarget="clear">Ta bort målvikt</button>` : ""}
        <label class="field" style="margin-top:12px">Vägningsdag<select data-weighday>${WD.map((w, i) => `<option value="${i}" ${weighDay() === i ? "selected" : ""}>${WD_LONG[i].replace(/^./, c => c.toUpperCase())}</option>`).join("")}</select></label>
        <label class="psw" style="margin-top:12px"><span class="grow">Visa vikt i Historik</span><input type="checkbox" class="switch" data-showweight ${S.hideWeight ? "" : "checked"}></label>
        <div class="muted small" style="margin-top:4px">Döljer du vikten används den ändå i kalorimålet. Sparade vägningar finns kvar.</div></section></div>`;
  },
  idag() {
    if (simpleMode()) return simpleHome();
    const m = macros(), e = eaten(), t = todaysPass(), d = t.d, w = t.w;
    m.kcal += burnedOn(TODAY);
    const done = !!(w && w.done), started = !done && (t.active || !!actRunning(d) || (w && d.ex.some(x => ((w.sets[x.id]) || []).some(z => z && z.ok))));
    const dailyEx = dailyList(logDate()), supp = S.supplements || [];
    const completed = dailyEx.filter(x => dailyDone(logDate(), x.id)).length + supp.filter(x => day().dailies["supp:" + x.id]).length;
    const total = dailyEx.length + supp.length, dailysOk = !dailysOn() || (total > 0 && completed === total);
    const foodOk = m.kcal > 0 && e.kcal >= m.kcal;
    const hr = new Date().getHours();
    const passes = weekSummary(weekStart(TODAY)).passes;
    const pz = activePause();
    const greeting = pz && !done && !started ? (pz.why === "sjuk" ? "Krya på dig" : pz.why === "semester" ? "Trevlig ledighet" : "Pausad")
      : homeGreeting(hr, { done, dailysOk, started, rest: !!t.rest, passes, goal: weekGoal(weekStart(TODAY)), foodOk });
    // Samma etiketter som på Träna: Nästa pass (flexibelt) eller Dagens pass (fasta dagar), Pågående och Genomfört
    const freeIdle = t.free && !done && !started;   // inget schema och inget loggat idag
    const passLab = t.rest ? "Vilodag" : done ? "Genomfört idag" : started ? "Pågående pass" : freeIdle ? "Träning idag" : passLabel(t);
    const date = cap(new Date().toLocaleDateString("sv-SE", { weekday: "long", day: "numeric", month: "long" }));
    // Siffran blir en grön bock när steget är klart; orange bara för det man trycker på
    const no = (n, ok) => `<span class="h3-no ${ok ? "ok" : ""}" aria-hidden="true">${ok ? icon("check", 14) : n}</span>`;
    const exN = `${d.ex.length} ${d.ex.length === 1 ? "övning" : "övningar"}`;
    const mins = Math.max(5, Math.round(d.ex.reduce((a, x) => a + (+x.sets || 0), 0) * 2.5 / 5) * 5);
    const passInfo = freeIdle ? (S.plan.motionOnly ? "Promenad, löpning, yoga …" : "Logga ett gympass eller motion") : d.id === "fritt" ? esc(`Gympass · ${d.ex.map(e => EX[e.id] ? EX[e.id].name : "").filter(Boolean).join(", ") || "inga övningar än"}`) : t.rest ? `Återhämtning · nästa pass ${WD_LONG[weekdayOf(t.next)]}` : isActDay(d) ? esc(`Motion · ${done && w.act ? actLine(w.act) : actGoal(d)}`)
      : [passMuscles(d), exN, d.ex.length ? `~${mins} min` : ""].filter(Boolean).map(esc).join(" · ");
    const passBtn = done ? `<button class="h3-btn ok" data-seepass="${d.id}">${icon("check", 16)}Passet klart · visa</button>`
      : freeIdle && S.plan.motionOnly ? `<button class="h3-btn primary" data-actnew="" data-actdate="${TODAY}">${icon("plus", 16)}Logga motion</button>`
      : freeIdle ? `<div class="row h3-actbtns"><button class="h3-btn primary" data-freegym>${icon("trana", 16)}Gympass</button><button class="h3-btn" data-actnew="" data-actdate="${TODAY}">${icon("aktivitet", 16)}Motion</button></div>`
      : t.rest ? `<button class="h3-btn ghost" data-tab="pass">Kör ett pass ändå</button>`
      : isActDay(d) ? `<div class="row h3-actbtns">${actButtons(d, "h3-btn")}</div>`
      : d.ex.length ? `<button class="h3-btn" data-focusstart="${d.id}">${icon("play", 16)}${started ? "Fortsätt" : "Starta"} ${esc(!started && typeof placePass === "function" && S.plan.days.includes(d) && placePass(curPlace()) ? placePass(curPlace()).name : d.name)}</button>
        ${!started && typeof placeHomeLine === "function" && S.plan.days.includes(d) ? placeHomeLine(d) : ""}`
      : `<button class="h3-btn ghost" data-seepass="${d.id}">Lägg till övningar</button>`;
    const ws = weekStart(TODAY), weighed = weekDates(ws).some(x => x <= TODAY && weights()[x] > 0), avg = weekAvgWeight(ws);
    const others = typeof social !== "undefined" && account.step === "in" && social.loaded ? social.feed.filter(a => !a.mine) : [];
    // Dagens tre saker: det som återstår först (numrerat), det som är klart krymper till en rad med bock
    // Veckomålet nått och inget pass idag: en lugn rad med bock i stället för en stor startknapp
    const wg = weekGoal(weekStart(TODAY)), weekDone = !done && !started && !t.rest && !t.free && wg > 0 && passes >= wg && d.ex.length > 0;
    const passCard = n => weekDone ? `<button class="h3-card h3-head done" data-seepass="${d.id}">${no(n, true)}<span class="grow"><b>Veckans ${S.plan.count} pass klara</b><small>Extra pass? Nästa är ${esc(d.name)} · ~${mins} min</small></span>${icon("right", 18)}</button>`
      : done ? `<button class="h3-card h3-head done" data-seepass="${d.id}">${no(n, true)}<span class="grow"><b>${esc(d.name)} klart</b><small>${passInfo}</small></span>${icon("right", 18)}</button>`
      : `<section class="h3-card h3-passcard ${done ? "done" : ""}"><button class="h3-head" data-seepass="${d.id}" aria-label="${passLab}: ${esc(d.name)}">${no(n, done)}
        <span class="grow"><span class="klabel ${done ? "oktext" : "accent"}">${passLab}</span><b class="h3-pass">${esc(t.rest ? "Vila" : freeIdle ? "Inget loggat än" : d.name)}</b><small>${passInfo}</small></span>${icon("right", 18)}</button>
        ${passBtn}</section>`;
    const foodCard = n => `<button class="h3-card h3-head ${foodOk ? "done" : ""}" data-tab="kost">${no(n, foodOk)}<span class="grow"><b>${foodOk ? "Kalorimålet nått" : "Logga dagens mat"}</b>
        <small>${tnum(e.kcal)} / ${tnum(m.kcal)} kcal · ${tnum(e.protein)} / ${tnum(m.protein)} g protein</small>
        ${foodOk ? "" : `<span class="h3-bar"><i style="width:${Math.min(100, Math.round(100 * e.kcal / Math.max(1, m.kcal)))}%"></i></span>`}</span>${icon("right", 18)}</button>`;
    const dailyCard = n => `<button class="h3-card h3-head ${dailysOk ? "done" : ""}" data-tab="dailys">${no(n, dailysOk)}<span class="grow"><b>${dailysOk ? "Dailys klara" : "Gör dina dailys"}</b>
        <small>${total ? `${completed} av ${total} idag` : "Lägg till det du vill göra varje dag"}</small></span>${icon("right", 18)}</button>`;
    // Under en paus: pausens kort i stället för passet och dailys (de går fortfarande att nå från flikarna)
    const items = pz && !done && !started ? [[foodCard, foodOk]] : [[passCard, done || !!t.rest || weekDone], [foodCard, foodOk], ...(dailysOn() ? [[dailyCard, dailysOk]] : [])];
    let nr = 0;
    const homeCards = [...items.filter(x => !x[1]), ...items.filter(x => x[1])].map(([f, ok]) => f(ok ? 0 : ++nr)).join("");
    return `<div class="home3">
      <header class="homehead"><div class="brand"><img src="icons/icon-192-v2.png" alt=""><div class="ordbild"><span class="wordmark">DRIV</span><span class="slogan">Ditt mål. <em>Ditt driv.</em></span></div></div>
        <span class="row h3-hbtns"><button class="gear avbtn frbtn" data-tab="vanner" aria-label="${others.length ? `Vänner · ${esc(others[0].name)} har tränat` : "Vänner"}">${icon("vanner", 20)}${others.length ? '<i class="frdot" aria-hidden="true"></i>' : ""}</button>
        <button class="gear avbtn setbtn" data-tab="profil" aria-label="Inställningar">${GEAR_SVG}</button></span></header>
      ${simpleMode() ? modeOffer() : S.tourAsked !== false ? "" : `<section class="tour-offer"><span class="h3-ic">${icon("info", 20)}</span><span class="grow"><b>Ny i Driv?</b><small>En kort rundtur visar var allt finns.</small></span>
        <button class="small primary" data-tourstart>Visa</button><button class="small ghost" data-tourskip>Inte nu</button></section>`}
      <div class="muted h3-date">${date}</div><h1 class="h3-greet">${greeting}</h1>
      ${streakStrip()}${pz && !done && !started ? pauseCard("h3") : ""}
      ${typeof monthCard === "function" ? monthCard() : ""}
      ${typeof friendsNudge === "function" ? friendsNudge() : ""}${accountNudge()}${installNudge()}
      ${homeCards}
</div>${typeof placeSheet === "function" ? placeSheet() : ""}`;
  },

  pass() {
    if (editDate) return pastView();
    if (ph && !focus) return phView();
    if (typeof placesPage !== "undefined" && placesPage && !focus) return placesView();
    if (fixPass && !focus) return fixView(dayById(fixPass) || currentPassDay());
    if (focus && !editing && !focus.suspended) return focusView();
    const d = currentPassDay();
    if (editing) return editView(d) + (exSheet != null && d.ex[exSheet] ? exSheetView(d) : "");
    if (passOpen && chosenDay) return passetView(d);
    if (exLib) return muscleView();
    // Förenklat läge har ingen Träna-sida: man kommer tillbaka till startsidan
    if (simpleMode()) { tab = "idag"; enPick = false; return simpleHome(); }
    return traningView() + (typeof placeSheet === "function" ? placeSheet() : "");
  },

  kost: () => kostView(),

  recept: () => receptView(),

  historik: () => historikView(),

  vanner() { return friendsView(); },
  minprofil() { return myProfilePage(); },

  kommande: () => upcomingFeaturesPage(),

  profil() {
    checkPush(); PROF_PAGES = {};
    const p = S.profile, m = macros(), rs = restSettings(), r = S.reminder;
    const cloudText = {
      cloud: account.step === "in" ? `✓ Sparas på ditt konto (${esc(account.email)}).` : "✓ Sparas på ditt konto och följer med mellan mobil och dator.",
      error: "Kunde inte spara till kontot just nu. Allt finns kvar i den här webbläsaren och sparas igen vid nästa ändring.",
      local: "Sparas i den här webbläsaren. Exportera för en säkerhetskopia.",
    }[cloud.status];
    const data = `<h3 class="sheet-sub">Data</h3><div class="muted" style="margin-bottom:8px">${cloudText}</div>
        <div class="row wrap"><button data-export>Exportera</button><button data-import>Importera</button>
        <button class="${confirmReset ? "primary" : "ghost"}" data-reset>${confirmReset ? "Tryck igen för att radera allt" : "Nollställ allt"}</button></div>
        ${importMsg ? `<div class="muted" style="margin-top:8px">${esc(importMsg)}</div>` : ""}
        <input type="file" id="importfile" accept="application/json" class="hidden">${installHelp()}
`;
    const friends = !sbEnabled ? "" : account.step !== "in" ? "Kräver ett konto"
      : social.profile ? `${social.friends.length ? `${social.friends.length} ${social.friends.length === 1 ? "vän" : "vänner"}` : "Inga vänner än"} · kod ${esc(social.profile.code)}` : "Välj ditt namn";
    const name = profName();
    const last = latestWeight();
    const group = (label, rows) => `<section class="pgroup" aria-label="${label}"><h2 class="klabel">${label}</h2><div class="card plist">${rows}</div></section>`;
    const pushSwitch = canPush() && account.step === "in"
      ? `<input type="checkbox" role="switch" class="switch" data-pushtoggle aria-label="Notiser" ${push.on ? "checked" : ""} ${push.busy ? "disabled" : ""}>` : "";
    const themeSeg = `<div class="tseg" role="radiogroup" aria-label="Utseende">${Object.entries(THEMES).map(([k, n]) =>
      `<button role="radio" data-theme-set="${k}" class="${themeNow() === k ? "on" : ""}" aria-checked="${themeNow() === k}" aria-pressed="${themeNow() === k}">${k === "auto" ? "Auto" : n}</button>`).join("")}</div>`;
    const figSeg = `<div class="tseg" role="radiogroup" aria-label="Figur">${[["m", "Man"], ["k", "Kvinna"]].map(([k, n]) =>
      `<button role="radio" data-figure-set="${k}" class="${figK() === (k === "k") ? "on" : ""}" aria-checked="${figK() === (k === "k")}">${n}</button>`).join("")}</div>`;
    const main = `<button class="backbtn" data-tab="${profBack}">${icon("left", 18)}${{ idag: "Hem", pass: "Träna", kost: "Kost", historik: "Historik" }[profBack] || "Tillbaka"}</button>
      <h1 class="ptitle">Inställningar</h1>
      <button class="card pcard pcardbtn" data-tab="minprofil" aria-label="Visa din profil">${myAvatar(name, "avatar")}
        <span class="grow col"><b>${esc(name)}</b><span class="muted small">Visa profil</span></span>${icon("right", 18)}</button>
      ${`<section class="pgroup" aria-label="Läge"><div class="card plist">` + profRow("lage", "list", "Läge", "", null, `<div class="tseg" role="radiogroup" aria-label="Läge">${[["enkel", "Förenklat"], ["avancerad", "Avancerat"]].map(([k, n]) =>
        `<button role="radio" data-modeset="${k}" class="${(simpleMode() ? "enkel" : "avancerad") === k ? "on" : ""}" aria-checked="${(simpleMode() ? "enkel" : "avancerad") === k}">${n}</button>`).join("")}</div>`) + `</div></section>`}
      ${group("Träning", `<div class="prow"><div class="prow-line"><button class="prow-head" data-tab="upplagg"><span class="pic">${icon("upplagg", 20)}</span><span class="grow"><b>Träningsschema</b>
          <span class="muted small">${esc(PROGRAMS[S.plan.program || "ppl"].name)} · ${S.plan.count} pass i veckan</span></span><span class="chev">${icon("right", 18)}</span></button></div></div>
        ${profRow("dailysav", "check", "Dailys", dailysOn() ? "Övningar och kosttillskott varje dag" : "Avstängt", null, `<input type="checkbox" class="switch" data-dailysav aria-label="Dailys på" ${dailysOn() ? "checked" : ""}>`)}
        ${profRow("paus", "paus", "Paus", pauseSummary(), pauseBody())}
        ${profRow("vila", "timer", "Vilotimer", rs.on ? `På · ${rs.compound} s basövningar, ${rs.iso} s övriga` : "Av", `
          <label class="card psw"><span class="grow">Starta en vilotimer när jag bockar av ett set</span><input type="checkbox" class="switch" data-resttoggle ${rs.on ? "checked" : ""}></label>
          <div class="grid2" style="margin-top:10px">
            <label class="field">Basövningar (sek)<input type="number" inputmode="numeric" id="restcompound" value="${rs.compound}"></label>
            <label class="field">Isolering och mage (sek)<input type="number" inputmode="numeric" id="restiso" value="${rs.iso}"></label></div>`)}
        ${profRow("aktiviteter", "aktivitet", "Annan träning", [S.actCount !== false ? "Räknas som pass" : "", S.actKcal ? "kcal läggs till" : ""].filter(Boolean).join(" · ") || "Padel, vandring och annat", `
          <label class="card psw"><span class="grow">En aktivitet på minst 45 minuter räknas som ett pass i veckan</span><input type="checkbox" class="switch" data-actcount ${S.actCount !== false ? "checked" : ""}></label>
          <label class="card psw"><span class="grow">Lägg till förbrända kcal i dagens kalorimål</span><input type="checkbox" class="switch" data-actkcal ${S.actKcal ? "checked" : ""}></label>
          <div class="muted small" style="margin-top:6px">Förbrända kcal är en uppskattning efter aktivitet, tid och din vikt. Den blir lätt för hög, därför är det avstängt från början.</div>`)}`)}
      ${group("Kost och kropp", `<div class="prow" id="p-varden"><div class="prow-line"><button class="prow-head" data-tab="varden"><span class="pic">${icon("profil", 20)}</span><span class="grow"><b>Dina värden</b>
          <span class="muted small">${S.profileSet === false ? "Standardvärden · ställ in dina" : `${p.age} år · ${p.height} cm · ${fmtNum(p.weight)} kg · BMI ${fmtNum(Math.round(bmiOf(p) * 10) / 10)}`}</span></span><span class="chev">${icon("right", 18)}</span></button></div></div>
        ${profRow("kalori", "kost", "Kalorimål", `${tnum(m.kcal)} kcal · ${{ cut: "Gå ner i vikt", keep: "Behåll vikten", bulk: "Bygg muskler" }[p.goal] || ""}`, `<section class="card pbig"><b>${tnum(m.kcal)}</b><span>kcal om dagen · Protein ${m.protein} g · Fett ${m.fat} g · Kolhydrater ${m.carbs} g</span></section>
          <section class="card"><label class="field">Mål<select data-prof="goal">${Object.entries(GOALS).map(([k, v]) => `<option value="${k}" ${p.goal === k ? "selected" : ""}>${v[0]}</option>`).join("")}</select></label>
          <button class="link small" data-tab="varden" style="margin-top:8px">Kön, ålder, längd, vikt och aktivitet ställer du in under Dina värden</button>
          <div class="muted" style="margin-top:10px">Underhåll (TDEE): ${tdee(p)} kcal · Mål: ${m.kcal} kcal</div>
          <div class="muted">Protein ${m.protein} g · Fett ${m.fat} g · Kolhydrater ${m.carbs} g</div>
          <label class="field" style="margin-top:10px">Eget kalorimål (lämna tomt för beräknat)
            <input type="number" inputmode="numeric" id="override" value="${S.kcalOverride || ""}" placeholder="${m.kcal}"></label></section>`)}
        <div class="prow" id="p-vikt"><div class="prow-line"><button class="prow-head" data-tab="vagning"><span class="pic">${icon("vikt", 20)}</span><span class="grow"><b>Vikt</b>
          <span class="muted small">${S.hideWeight ? "Dold" : `Vägning varje ${WD_LONG[weighDay()]}`}</span></span><span class="chev">${icon("right", 18)}</span></button></div></div>`)}
      ${group(sbEnabled ? "Vänner och notiser" : "Notiser", `${sbEnabled ? `<div class="prow" id="p-vanner"><div class="prow-line"><button class="prow-head" data-tab="vanner"><span class="pic">${icon("vanner", 20)}</span><span class="grow"><b>Vänner</b>
          <span class="muted small">${friends}</span></span><span class="chev">${icon("right", 18)}</span></button></div></div>` : ""}
        ${profRow("notiser", "bell", "Notiser", pushSummary(), pushBody(), pushSwitch)}
        ${hasDailies() && dailysOn() ? profRow("paminnelse", "kalender", "Påminnelse i kalendern", r ? `För dina dailys · kl. ${esc(r.time)}` : "För dina dailys · ingen vald", reminderCard()) : ""}`)}
      ${group("Appen", `${profRow("utseende", "utseende", "Utseende", "", null, themeSeg)}
        ${profRow("figur", "profil", "Figur", "I kroppskartan", null, figSeg)}
        ${profRow("guide", "info", "Appguide", "En kort rundtur genom flikarna", null, `<button class="small" data-tourstart>Starta</button>`)}

        <div class="prow"><div class="prow-line"><button class="prow-head" data-tab="kommande"><span class="pic">${icon("idea", 20)}</span><span class="grow"><b>Nyheter</b>
          <span class="muted small">Vad som är nytt och vad som är på gång</span></span><span class="chev">${icon("right", 18)}</span></button></div></div>
        <div class="prow"><div class="prow-line"><a class="prow-head" href="integritet.html" target="_blank" rel="noopener"><span class="pic">${icon("info", 20)}</span><span class="grow"><b>Dina uppgifter</b>
          <span class="muted small">Vad Driv sparar och dina rättigheter</span></span><span class="chev">${icon("right", 18)}</span></a></div></div>
        ${sbEnabled ? profRow("tyck", "chat", "Tyck till", "Vad saknas, vad är krångligt?", feedbackCard()) : ""}
        ${sbEnabled ? profRow("statistik", "trend", "Anonym statistik", S.noStats ? "Av" : "Hjälper oss se vad som används och vad som går fel", null,
          `<input type="checkbox" role="switch" class="switch" data-nostats aria-label="Skicka anonym statistik" ${S.noStats ? "" : "checked"}>`) : ""}
        ${typeof stats !== "undefined" && stats.admin ? `<div class="prow"><div class="prow-line"><button class="prow-head" data-tab="statistik"><span class="pic">${icon("trend", 20)}</span><span class="grow"><b>Statistik</b>
          <span class="muted small">Aktiva, händelser och fel (bara för dig)</span></span><span class="chev">${icon("right", 18)}</span></button></div></div>` : ""}
        ${isDevAccount() ? `<div class="prow"><div class="prow-line"><button class="prow-head" data-opentest><span class="pic">${icon("test", 20)}</span><span class="grow"><b>Testläge</b>
          <span class="muted small">Klicka runt på en kopia av din data, utan att störa din träning</span></span><span class="chev">${icon("right", 18)}</span></button></div></div>` : ""}`)}
`;
    return profOpen && PROF_PAGES[profOpen] ? profPage(profOpen) : main;
  },
};

// Logga i efterhand (från Historik): välj pass och fyll i alla set på en gång
function pastView() {
  const d = currentPassDay();
  const w = workoutOn(logDate(), d.id);
  const Day = dateLabel(editDate).replace(/^./, c => c.toUpperCase());
  return `<button class="small ghost backlink" data-editdone>‹ Tillbaka till Historik</button>
      <h1>Logga i efterhand</h1><div class="pastsub">${Day} · vecka ${weekNo(editDate)}</div>
      <div class="muted small pastnote">Ett pass du redan har gjort. Inget startas, fyll bara i vad du lyfte.</div>
      ${dayPicker(d && d.id)}
      ${!d.ex.length ? `<div class="card muted">Passet har inga övningar än.</div>`
        : `${pastLog(d, w)}
          ${w && w.done ? `<div class="card done-card"><b>Passet är sparat för ${dateLabel(editDate)}.</b>
                <button class="small" style="margin-top:8px" data-finish="${d.id}">Öppna passet igen</button></div>`
            : `<button class="primary wide bigbtn" data-finish="${d.id}">Spara och gå tillbaka till Historik</button>
               <div class="muted small finish-note">Passet sparas på ${dateLabel(editDate)}.</div>`}`}
      ${actsCard(logDate(), "Annan träning den här dagen")}`;
}

// Utseende: automatiskt (som telefonen), ljust eller mörkt. Sparas per enhet.
const THEMES = { auto: "Automatiskt", light: "Ljust", dark: "Mörkt" };
// Mörkt är standard; Automatiskt följer telefonen
function themeNow() { try { return localStorage.getItem("driv-theme") || "dark"; } catch (e) { return "dark"; } }
function setTheme(t) {
  try { localStorage.setItem("driv-theme", t); } catch (e) {}
  if (t === "auto") delete document.documentElement.dataset.theme; else document.documentElement.dataset.theme = t;
}

let setupFrom = null;

// Profilen är en lista där en rad i taget kan fällas ut
let profOpen = null;
// Testläget nås från profilen för utvecklarens konto. Bara en hash av e-posten står i koden.
const fnvHash = str => { let h = 0x811c9dc5; for (const b of new TextEncoder().encode(str)) h = Math.imul((h ^ b) >>> 0, 0x01000193) >>> 0; return h.toString(16).padStart(8, "0"); };
const isDevAccount = () => account.step === "in" && fnvHash(String(account.email || "").trim().toLowerCase()) === "b24ae646";
// Namnet i profilen: det vännerna ser, annars det sparade, annars början på e-posten
// Hälsningen på Hem: dagens läge först (klart, påbörjat, vilodag, veckan klar), annars tiden på dygnet
// "Allt klart" bara när träningen (eller vilodagen), Dailys och kalorimålet är klara.
// foodOk saknas i äldre anrop och räknas då som klart.
function homeGreeting(hr, { done, dailysOk, started, rest, passes, goal, foodOk = true }) {
  const night = hr < 5, eve = hr >= 21;
  if (done && dailysOk && foodOk) return eve || night ? "Allt klart, sov gott" : "Allt klart för idag";
  if (done && dailysOk) return eve || night ? "Bra jobbat, sov gott" : "Bra jobbat idag!";
  if (done) return eve || night ? "Bra jobbat, sov gott" : hr < 12 ? "Passet är gjort" : "Bra jobbat idag";
  if (started) return "Fortsätt där du var";
  if (night) return "God natt";
  if (goal && passes >= goal) return "Veckans pass är klara";
  if (rest) return eve ? "Dags att varva ner" : hr < 10 ? "God morgon" : "Ta det lugnt idag";
  return hr < 10 ? "God morgon" : hr < 17 ? "God dag" : eve ? "Dags att varva ner" : "God kväll";
}
const profName = () => (social.profile && social.profile.name) || S.name || (account.step === "in" ? account.email.split("@")[0] : "Du");
// body null: raden fälls inte ut (valet ligger direkt i raden). extra: en kontroll till höger, t.ex. en strömbrytare.
// En rad i Inställningar. Har den innehåll (body) öppnar den en egen sida med samma upplägg som de andra;
// annars är reglaget (extra) själva raden, som Utseende och Figur.
let PROF_PAGES = {};
const PROF_INTRO = {
  tyck: "Vad är krångligt, vad saknas, vad gillar du? Allt hjälper Driv att bli bättre.",
  paus: "Sjuk, på semester eller behöver vila? Under en paus bryts inte sviten, veckans mål krymper och påminnelserna tystnar.",
  vila: "Efter varje set räknar en timer ned vilan. Basövningar behöver längre vila än isolering och mage.",
  aktiviteter: "Padel, löpning, vandring och annat som du loggar med tid.",
  kalori: "Räknas fram från dig och ditt mål. Ändra det som inte stämmer.",
  notiser: "Driv kan påminna dig även när appen är stängd.",
  paminnelse: "En daglig påminnelse i telefonens kalender om dina dailys.",
  konto: "Din profilbild och ditt namn, inloggning och säkerhetskopia av allt du loggat.",
};
function profRow(id, ic, title, summary, body, extra = "") {
  const inner = `<span class="pic">${icon(ic, 20)}</span><span class="grow"><b>${title}</b>${summary ? `<span class="muted small">${summary}</span>` : ""}</span>`;
  if (body === null) return `<div class="prow" id="p-${id}"><div class="prow-line"><div class="prow-head">${inner}</div>${extra}</div></div>`;
  PROF_PAGES[id] = { title, body: (extra ? `<div class="card psw">${inner}${extra}</div>` : "") + body };
  return `<div class="prow" id="p-${id}"><div class="prow-line"><button class="prow-head" data-psec="${id}">${inner}<span class="chev">${icon("right", 18)}</span></button></div></div>`;
}
function profPage(id) {
  const p = PROF_PAGES[id];
  return `<button class="backbtn" data-psec="">${icon("left", 18)}Inställningar</button>
    <h1 class="ptitle">${p.title}</h1>${PROF_INTRO[id] ? `<p class="muted pintro">${PROF_INTRO[id]}</p>` : ""}
    <div class="ppage">${p.body}</div>`;
}
function openProfRow(id, focusId) {
  tab = "profil"; profOpen = id; render(); window.scrollTo(0, 0);
  const f = focusId && document.getElementById(focusId);
  if (f) f.focus();
}

// Unika livsmedel/måltider från loggen, senast först
let recentCache = [];
function recentFoods() {
  const seen = new Set(), out = [];
  for (const d of Object.keys(S.log).sort().reverse()) {
    for (const f of S.log[d].food.slice().reverse()) {
      const key = f.name.trim().toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      out.push(f);
      if (out.length >= 30) return (recentCache = out);
    }
  }
  return (recentCache = out);
}

function profileFields(p, noGoal) {
  const sel = (f, opts) => `<select data-prof="${f}">${opts.map(([v, l]) => `<option value="${v}" ${String(p[f]) === String(v) ? "selected" : ""}>${l}</option>`).join("")}</select>`;
  const num = (f, l) => `<label class="field">${l}<input type="number" inputmode="${f === "age" ? "numeric" : "decimal"}" step="${f === "age" ? 1 : 0.1}" data-prof="${f}" value="${p[f]}"></label>`;
  return `<div class="grid2"><label class="field">Kön${sel("sex", [["m", "Man"], ["f", "Kvinna"]])}</label>${num("age", "Ålder")}
    ${num("height", "Längd (cm)")}${num("weight", "Vikt (kg)")}</div>
    <label class="field" style="margin-top:10px">Aktivitet${sel("activity", ACTIVITY)}</label>
    ${noGoal ? "" : `<label class="field" style="margin-top:10px">Mål${sel("goal", Object.entries(GOALS).map(([k, v]) => [k, v[0]]))}</label>`}`;
}

function exDone(w, ex) {
  const sets = w && w.sets[ex.id];
  if (!sets) return false;
  for (let i = 0; i < ex.sets; i++) if (!(sets[i] && sets[i].ok)) return false;
  return true;
}

// Förra gångens set, som förslag: senaste gången före dagen man loggar. Loggar man en tidigare
// dag och övningen inte gjorts före den, används närmaste gången efter.
function lastSets(exId) {
  const date = logDate(), dates = Object.keys(S.log).filter(d => d !== date).sort();
  const order = [...dates.filter(d => d < date).reverse(), ...dates.filter(d => d > date)];
  for (const d of order) {
    const w = workoutsOn(d).filter(x => (x.sets[exId] || []).some(hasData)).pop();
    if (w) return w.sets[exId];
  }
  return null;
}


// ---------- Supersets ----------
// ex.ss = true betyder att övningen körs växelvis med nästa. En grupp är övningar i rad som hänger ihop.
function ssGroup(d, idx) {
  let a = idx, b = idx;
  while (a > 0 && d.ex[a - 1].ss) a--;
  while (b < d.ex.length - 1 && d.ex[b].ss) b++;
  return b > a ? [a, b] : null;
}
// Nästa övning i samma varv som ännu inte gjort set i, eller null om varvet är slut
function ssNext(d, idx, i) {
  const g = ssGroup(d, idx), w = workoutOn(logDate(), d.id);
  if (!g) return null;
  for (let k = idx + 1; k <= g[1]; k++) {
    const st = w && w.sets[d.ex[k].id] && w.sets[d.ex[k].id][i];
    if (i < d.ex[k].sets && !(st && st.ok)) return k;
  }
  return null;
}
const ssLabel = (d, idx) => { const g = ssGroup(d, idx); return g ? `Superset ${idx - g[0] + 1}/${g[1] - g[0] + 1}` : ""; };

// Övningslistor kan ligga i ett passdag-id, "draft:<index>" (upplägget) eller "daily"
function exList(target) {
  if (target === "daily") return S.daily;
  if (target.startsWith("dag:")) return dailyList(target.slice(4));
  if (target.startsWith("rut:")) return routineById(target.slice(4)).ex;
  if (target.startsWith("draft:")) return draft.days[+target.slice(6)].ex;
  return dayById(target).ex;
}
function targetCats(target) {
  if (isDailyT(target)) return ["core"];
  const d = target.startsWith("draft:") ? draft.days[+target.slice(6)] : dayById(target);
  return TYPES[d.type].cats;
}

// Rader med byt/ta bort; withOrder lägger till sortering och set × reps
function exRows(target, list, withOrder) {
  return list.map((e, i) => `<div class="subex">${thumb(e.id, "sm")}
      <div class="grow"><b>${esc(EX[e.id].name)}</b>${isDailyT(target) ? "" : muscleLine(e.id)}${EX[e.id].cat === "cardio" ? `<div class="muted">${esc(e.reps || EX[e.id].muscles)}</div>`
        : `<div class="row" style="margin-top:4px">
        <input type="number" inputmode="numeric" min="1" style="width:52px" value="${e.sets}" data-ed="${i}" data-t="${target}" data-f="sets" aria-label="Antal set"><span class="muted">×</span>
        <input type="text" inputmode="numeric" style="width:76px" value="${esc(e.reps)}" data-ed="${i}" data-t="${target}" data-f="reps" aria-label="Reps"></div>`}</div>
      ${withOrder ? `<div class="col"><button class="small ghost" data-mv="-1" data-t="${target}" data-idx="${i}" ${i ? "" : "disabled"} aria-label="Flytta upp">↑</button>
        <button class="small ghost" data-mv="1" data-t="${target}" data-idx="${i}" ${i < list.length - 1 ? "" : "disabled"} aria-label="Flytta ned">↓</button></div>` : ""}
      <button class="small" data-swap="${target}" data-idx="${i}">Byt</button>
      <button class="small ghost" data-xdel="${target}" data-idx="${i}" aria-label="Ta bort">${icon("close", 18)}</button></div>
      ${withOrder && !isDailyT(target) && i < list.length - 1 ? `<button class="sslink ${e.ss ? "on" : ""}" data-ss="${target}" data-idx="${i}" aria-pressed="${!!e.ss}">${e.ss
        ? `Superset med ${esc(EX[list[i + 1].id].name)} <span class="muted">· tryck för att dela</span>` : "＋ Superset med nästa"}</button>` : ""}`).join("") +
    `<button class="small" style="margin-top:8px" data-openpick="${target}">+ Lägg till ${isDailyT(target) ? "daily" : "övning"}</button>`;
}

// ---------- Muskelkartan ----------
// Vilka muskelgrupper varje passtyp ska träna. Saknas typen (eget pass) visas inget kort.
const TYPE_TARGETS = {
  push: "brost axlar triceps", cpush: "brost axlar triceps", pull: "rygg biceps", cpull: "rygg biceps",
  legs: "framsida_lar baksida_lar sate vader", lower: "framsida_lar baksida_lar sate vader",
  clegs: "framsida_lar baksida_lar sate mage", upper: "brost rygg axlar biceps triceps",
  full: "brost rygg axlar framsida_lar baksida_lar", cfull: "brost rygg axlar framsida_lar baksida_lar",
  hfull: "brost rygg axlar framsida_lar baksida_lar", glutes: "sate baksida_lar framsida_lar",
  chest: "brost triceps", back: "rygg biceps", shoulders: "axlar", arms: "biceps triceps underarmar",
  str5a: "framsida_lar brost rygg", str5b: "framsida_lar axlar rygg", sq: "framsida_lar sate", bp: "brost triceps",
  dl: "baksida_lar sate rygg", chestback: "brost rygg", shoulderarms: "axlar biceps triceps",
};
const targetsOf = type => (TYPE_TARGETS[type] || "").split(" ").filter(Boolean);
// Med: någon övning har muskeln som huvudmuskel. Delvis: bara som hjälpmuskel. Saknas: ingen alls.
function muscleStatus(type, list) {
  return targetsOf(type).map(key => {
    const prim = list.filter(e => EX[e.id] && (EX[e.id].prim || []).includes(key)).length;
    const sec = list.filter(e => EX[e.id] && (EX[e.id].sec || []).includes(key)).length;
    return { key, label: MUSCLE_GROUPS[key], state: prim ? "ok" : sec ? "part" : "miss", prim };
  });
}
const joinOch = xs => xs.length < 2 ? xs.join("") : `${xs.slice(0, -1).join(", ")} och ${xs[xs.length - 1]}`;
const capFirst = s => s.charAt(0).toUpperCase() + s.slice(1);
function muscleAdvice(type, status) {
  const red = status.filter(s => s.state === "miss").map(s => s.label.toLowerCase());
  const part = status.filter(s => s.state === "part").map(s => s.label.toLowerCase());
  if (red.length && part.length) return `Lägg till en övning för ${joinOch(red)}. ${capFirst(joinOch(part))} tränas bara indirekt.`;
  if (red.length) return `Lägg till en övning för ${joinOch(red)}.`;
  if (part.length) return `${capFirst(joinOch(part))} tränas bara indirekt. En egen övning ger mer effekt.`;
  return `Bra! Passet täcker allt ${TYPES[type].label} ska träna.`;
}
// Högst tre övningar som inte finns i passet och har en röd eller orange muskel som huvudmuskel; röda först.
// Övningarna ska passa passet: kroppsvikt i calisthenics, hantlar eller kroppsvikt i hantelpassen.
function muscleSuggestions(type, list, status) {
  const need = [...status.filter(s => s.state === "miss"), ...status.filter(s => s.state === "part")].map(s => s.key);
  if (!need.length) return [];
  const have = new Set(list.map(e => e.id)), cats = TYPES[type].cats;
  const fits = id => cats.includes("bw") ? !!EX[id].bw : type === "hfull" ? ["db", "bw"].includes(gearGroup(id)) : true;
  const rank = id => Math.min(...EX[id].prim.map(m => need.includes(m) ? need.indexOf(m) : 99));
  return Object.keys(EX).filter(id => EX[id].prim && !have.has(id) && fits(id) && rank(id) < 99)
    .map((id, i) => ({ id, r: rank(id), i })).sort((a, b) => a.r - b.r || a.i - b.i).slice(0, 3).map(x => x.id);
}
// Gubben fram och bak: bara passets målmuskler färgas, resten och huvudet är neutralt grått
const FIG_FRONT = [
  ["axlar", '<ellipse cx="29" cy="41" rx="8" ry="8.5"/><ellipse cx="71" cy="41" rx="8" ry="8.5"/>'],
  ["brost", '<path d="M49 33 L37 33 Q31 35 32 44 Q34 54 43 55 Q49 55 49 50 Z"/><path d="M51 33 L63 33 Q69 35 68 44 Q66 54 57 55 Q51 55 51 50 Z"/>'],
  ["biceps", '<ellipse cx="24" cy="61" rx="5" ry="10"/><ellipse cx="76" cy="61" rx="5" ry="10"/>'],
  ["underarmar", '<ellipse cx="21" cy="85" rx="4.5" ry="11"/><ellipse cx="79" cy="85" rx="4.5" ry="11"/>'],
  ["mage", '<rect x="43" y="58" width="14" height="36" rx="6"/><path d="M41 58 Q36 70 38 92 L41 92 Z"/><path d="M59 58 Q64 70 62 92 L59 92 Z"/>'],
  ["framsida_lar", '<ellipse cx="42" cy="130" rx="8" ry="22"/><ellipse cx="58" cy="130" rx="8" ry="22"/>'],
  ["", '<ellipse cx="42" cy="174" rx="5" ry="14"/><ellipse cx="58" cy="174" rx="5" ry="14"/>'],
];
const FIG_BACK = [
  ["rygg", '<path d="M50 29 L39 36 L50 47 L61 36 Z"/><path d="M48 49 Q37 47 35 58 Q37 71 48 76 Z"/><path d="M52 49 Q63 47 65 58 Q63 71 52 76 Z"/><rect x="45" y="77" width="10" height="16" rx="4"/>'],
  ["axlar", '<ellipse cx="29" cy="41" rx="8" ry="8.5"/><ellipse cx="71" cy="41" rx="8" ry="8.5"/>'],
  ["triceps", '<ellipse cx="24" cy="61" rx="5" ry="10"/><ellipse cx="76" cy="61" rx="5" ry="10"/>'],
  ["underarmar", '<ellipse cx="21" cy="85" rx="4.5" ry="11"/><ellipse cx="79" cy="85" rx="4.5" ry="11"/>'],
  ["sate", '<ellipse cx="42" cy="104" rx="8" ry="8"/><ellipse cx="58" cy="104" rx="8" ry="8"/>'],
  ["baksida_lar", '<ellipse cx="42" cy="136" rx="7" ry="18"/><ellipse cx="58" cy="136" rx="7" ry="18"/>'],
  ["vader", '<ellipse cx="42" cy="174" rx="6" ry="13"/><ellipse cx="58" cy="174" rx="6" ry="13"/>'],
];
const STATE_WORD = { ok: "med", part: "delvis", miss: "saknas" };
function muscleFigure(parts, status, side) {
  const st = Object.fromEntries(status.map(s => [s.key, s.state]));
  const inFig = new Set(parts.map(([k]) => k)), shown = status.map(s => s.key).filter(k => inFig.has(k));
  const label = `${side}: ${shown.length ? shown.map(k => `${MUSCLE_GROUPS[k].toLowerCase()} ${STATE_WORD[st[k]]}`).join(", ") : "inga muskler i passet"}`;
  return `<figure class="mfig"><svg width="60" height="120" viewBox="0 0 100 200" role="img" aria-label="${label}">
    <g class="m-head"><circle cx="50" cy="14" r="9"/><rect x="46" y="23" width="8" height="7" rx="2"/></g>
    ${parts.map(([k, shapes]) => `<g class="m-${st[k] || "off"}">${shapes}</g>`).join("")}</svg><figcaption>${side === "Framsida" ? "Fram" : "Bak"}</figcaption></figure>`;
}
// Samma anatomibild som Övningar, fast liten: muskelgrupperna i passet färgas efter status
const GROUP_TO_MUSKEL = { brost: ["brost"], axlar: ["axlar"], triceps: ["triceps"], biceps: ["biceps"], underarmar: ["biceps"], mage: ["mage"],
  rygg: ["overrygg", "lats", "landrygg"], framsida_lar: ["lar_fram"], baksida_lar: ["lar_bak"], sate: ["sate"], vader: ["vader"] };
function muscleFigureReal(status, side) {
  const states = {};
  for (const s of status) for (const k of GROUP_TO_MUSKEL[s.key] || []) states[k] = s.state;
  const shown = status.filter(s => (GROUP_TO_MUSKEL[s.key] || []).some(k => (figK() ? ANAT_K : ANAT)[side === "Framsida" ? "f" : "b"].regs.some(r => r[0] === k)));
  const label = `${side}: ${shown.length ? shown.map(s => `${MUSCLE_GROUPS[s.key].toLowerCase()} ${STATE_WORD[s.state]}`).join(", ") : "inga muskler i passet"}`;
  const f = side === "Framsida";
  return `<figure class="mfig mfig-real">${anatSvg(f ? "f" : "b", { labels: false, states, vb: f ? "40 20 560 1200" : "660 20 560 1200", label })}<figcaption>${f ? "Fram" : "Bak"}</figcaption></figure>`;
}
const STATE_ICON = { ok: '<path d="M5 12.5l4.5 4.5L19 7.5"/>', part: '<path d="M6 12h12"/>', miss: '<path d="M12 6v7M12 18v.5"/>' };
// Kortet ovanför övningslistan när man ändrar ett pass
function muscleCard(target, type, list) {
  if (!TYPES[type] || !targetsOf(type).length) return "";
  const status = muscleStatus(type, list), sugg = muscleSuggestions(type, list, status), allOk = status.every(s => s.state === "ok");
  const detail = s => s.state === "ok" ? `${s.prim} ${s.prim === 1 ? "övning" : "övningar"}` : s.state === "part" ? "Delvis, bara indirekt" : "Saknas";
  return `<section class="card mcard" aria-label="Muskler i passet">
    <div class="mtop"><div class="mfigs">${muscleFigureReal(status, "Framsida")}${muscleFigureReal(status, "Baksida")}</div>
      <div class="mlist"><div class="klabel">${esc(TYPES[type].label)} tränar</div>
        ${status.map(s => `<div class="mrow"><span class="mdot ${s.state}" aria-hidden="true"><svg viewBox="0 0 24 24">${STATE_ICON[s.state]}</svg></span>
          <span class="grow"><b>${s.label}</b><span class="mdet ${s.state}">${detail(s)}</span></span></div>`).join("")}</div></div>
    <div class="mlegend" aria-hidden="true"><span><i class="mdot ok"></i>Med</span><span><i class="mdot part"></i>Delvis</span><span><i class="mdot miss"></i>Saknas</span></div>
    <div class="mrec ${allOk ? "ok" : ""}">${icon("idea", 18)}<span>${muscleAdvice(type, status)}</span></div>
    ${sugg.length ? `<div class="msugg">${sugg.map(id => `<button class="small" data-mcadd="${id}" data-t="${target}">${icon("plus", 14)}${esc(EX[id].name)}</button>`).join("")}</div>` : ""}
  </section>`;
}
// Musklerna under övningens namn: huvudmuskeln i fet stil, hjälpmusklerna grå
function muscleLine(id) {
  const e = EX[id];
  if (!e || !e.prim) return "";
  return `<div class="mline"><b>${e.prim.map(k => MUSCLE_GROUPS[k]).join(", ")}</b>${e.sec.length ? ` · ${e.sec.map(k => MUSCLE_GROUPS[k].toLowerCase()).join(", ")}` : ""}</div>`;
}

const norm = s => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");

// Bästa set vecka för vecka, de senaste tolv veckorna
function weeklySeries(id) {
  const out = [];
  for (let k = 11; k >= 0; k--) {
    const ws = shift(weekStart(TODAY), -7 * k), b = exWeek(id, ws);
    out.push({ ws, week: weekNo(ws), best: b });
  }
  return out;
}
function chartModal(id) {
  const series = weeklySeries(id), pts = series.filter(x => x.best);
  // Vikt om övningen körts med vikt, annars reps eller sekunder
  const useKg = pts.some(x => x.best.kg), val = b => b ? (useKg ? +b.kg : +b.reps) : 0;
  const unit = useKg ? "kg" : repUnit(id);
  if (pts.length < 2) return `<div class="muted" style="margin:12px 0">Grafen visas när du loggat ${esc(EX[id].name)} två olika veckor.</div>`;
  const best = Math.max(...pts.map(x => val(x.best))), first = pts[0], last = pts[pts.length - 1], diff = Math.round((val(last.best) - val(first.best)) * 10) / 10;
  const isPb = val(last.best) >= best, firstI = series.indexOf(first);
  const vals = series.map((s, i) => ({ v: val(s.best), cls: s.best && val(s.best) >= best ? "pb" : "",
    tip: s.best ? `v.${s.week} · ${fmtSet(s.best, id)}` : `v.${s.week} · inte gjord`,
    top: s.best && (i === firstI || val(s.best) >= best) ? chNum(val(s.best)) : "",
    label: i === 0 || i === series.length - 1 || i === 6 ? `v.${s.week}` : "" }));
  return `<div class="ch-hero"><b>${fmtNum(val(last.best))}</b><span>${useKg ? `kg × ${last.best.reps}` : unit}</span></div>
    <span class="ch-chip ${isPb ? "acc" : diff > 0 ? "ok" : ""}">${isPb ? "Rekord · " : ""}${diff > 0 ? `+${fmtNum(diff)}` : diff < 0 ? `−${fmtNum(-diff)}` : "±0"} ${unit} på ${series.length - firstI} veckor</span>
    ${barChart({ vals, base: Math.max(0, Math.floor(Math.min(...pts.map(x => val(x.best))) * 0.8 / 5) * 5), aria: `Bästa set per vecka i ${EX[id].name}` })}
    <div class="ch-note muted small">Stapeln är veckans bästa set. Orange är rekordet. Tryck på en stapel för att se den.</div>
    <table class="charttable"><tr><th>Vecka</th><th>Bästa set</th></tr>
      ${pts.slice().reverse().map(s => `<tr><td>v.${s.week}</td><td>${fmtSet(s.best, id)}</td></tr>`).join("")}</table>`;
}

// ---------- Veckobrev ----------
// Övningar där veckans bästa set slog allt du gjort tidigare
function weekRecords(ws) {
  const ids = new Set();
  for (const d of weekDates(ws)) {
    for (const id of exIdsOn(d)) if (EX[id]) ids.add(id);
  }
  const out = [];
  for (const id of ids) {
    const best = exWeek(id, ws), before = bestBefore(id, ws);
    if (best && before && betterSet(best, before)) out.push({ id, best });
  }
  return out;
}
function weekLetter(ws) {
  const prevWs = shift(ws, -7), cur = weekSummary(ws), prev = weekSummary(prevWs);
  const plus = weekPlus(ws), recs = weekRecords(ws), tried = plus.plus + plus.same + plus.minus;
  const wNow = weekAvgWeight(ws), wPrev = weekAvgWeight(prevWs);
  const goalPasses = S.plan.count;
  const headline = cur.passes >= goalPasses ? "Alla pass klara – starkt jobbat!"
    : cur.passes ? `${cur.passes} av ${goalPasses} pass. Varje pass räknas.` : "Ingen träning loggad den här veckan. Ny chans nu!";
  // Fyra siffror i rutnät, sedan personbästa som en lista
  const stat = (label, value, extra = "") => `<div class="lstat"><div class="klabel">${label}</div><div class="lbig">${value}</div>${extra}</div>`;
  const stats = [
    stat("Pass", `${cur.passes} av ${goalPasses}`, prev.passes || cur.passes ? deltaBadge(cur.passes - prev.passes, "mot förra") : ""),
    hasDailies() ? stat("Alla dailys", `${cur.dailies} av 7 dagar`) : "",
    !S.hideWeight && wNow != null ? stat("Vikt, snitt", `${fmtNum(wNow)} kg`, wPrev != null ? weightBadge(wNow - wPrev) : "") : "",
    cur.kcal ? stat("Kalorier per dag", tnum(cur.kcal), `<span class="muted small">mål ${tnum(macros().kcal)}</span>`) : "",
    cur.km || prev.km ? stat("Löpning", `${fmtNum(cur.km)} km`) : "",
  ].filter(Boolean).slice(0, 4).join("");
  return `<div class="letter">
    <div class="muted small">Vecka ${weekNo(ws)} · ${+ws.slice(8)}/${+ws.slice(5, 7)} – ${+shift(ws, 6).slice(8)}/${+shift(ws, 6).slice(5, 7)}</div>
    <h3>${headline}</h3>
    <div class="lstats">${stats}</div>
    ${tried ? `<div class="lline"><b>${plus.plus} av ${tried}</b> övningar gick framåt mot förra veckan</div>` : ""}
    ${recs.length ? `<h4 class="sheet-sub">Nya personbästa</h4>
      ${recs.slice(0, 5).map(r => `<div class="lpb"><span class="grow">${esc(EX[r.id].name)}</span><b>${fmtSet(r.best, r.id)}</b></div>`).join("")}
      ${recs.length > 5 ? `<div class="muted small">och ${recs.length - 5} till</div>` : ""}` : ""}
    ${plusStreak() > 1 ? `<div class="letter-foot">${plusStreak()} plusveckor i rad. Håll i!</div>` : ""}
  </div>`;
}
// På söndagar visas den här veckan, på måndagar förra veckan, tills man stänger brevet
function letterWeekToShow() {
  const wd = weekdayOf(TODAY), ws = wd === 6 ? weekStart(TODAY) : wd === 0 ? shift(weekStart(TODAY), -7) : null;
  if (!ws || S.letterSeen === ws) return null;
  const sum = weekSummary(ws);
  return sum.passes || sum.dailies || sum.kcal || Object.keys(S.log).some(d => d >= ws && d < shift(ws, 7)) ? ws : null;
}

// Konfetti runt bocken när passet är klart. Samma mönster varje gång (fast frö).
function confetti() {
  const cols = ["#ff6b1a", "#6fd99a", "#fbbf24", "#5e95ff", "#ff8a47", "#b17cff"];
  let seed = 7;
  const rnd = () => (seed = (seed * 9301 + 49297) % 233280) / 233280;
  const parts = [];
  for (let i = 0; i < 28; i++) {
    const a = rnd() * Math.PI * 2, r = 46 + rnd() * 64, x = (160 + Math.cos(a) * r * 1.5).toFixed(1), y = (64 + Math.sin(a) * r * 0.7).toFixed(1);
    const c = cols[i % cols.length], rot = Math.round(rnd() * 180), dl = (rnd() * 0.25).toFixed(2);
    parts.push(i % 3 ? `<rect x="${x}" y="${y}" width="8" height="3.5" rx="1.5" fill="${c}" transform="rotate(${rot} ${x} ${y})" style="animation-delay:${dl}s"/>`
      : `<circle cx="${x}" cy="${y}" r="2.6" fill="${c}" style="animation-delay:${dl}s"/>`);
  }
  return `<svg class="confetti" viewBox="0 0 320 130" aria-hidden="true">${parts.join("")}</svg>`;
}

// Skärmen när ett pass är klart: tid, set, nya personbästa och total vikt, och delning med vänner
// Efter passet: ett diskret val att spara det som passmall, med eget namn
function tplOffer(d) {
  if (isTpl(d) || !passDone.ex || !passDone.ex.length) return "";
  if (passDone.tplSaved) return `<div class="pdtpl saved">${icon("check", 16)}<span>Sparad som eget pass: <b>${esc(passDone.tplSaved)}</b></span></div>`;
  if (passDone.tplNaming) return `<section class="card pdtpl naming" aria-label="Spara som eget pass">
      <label class="klabel" for="tplname">Namn på passet</label>
      <input id="tplname" type="text" maxlength="40" placeholder="T.ex. Jobbet, Gymmet, Hemma" value="${esc(d.name)}" autocomplete="off">
      <div class="row sheetbtns"><button class="grow" data-tplcancel>Avbryt</button><button class="grow primary" data-tplsave>Spara</button></div></section>`;
  return `<button class="ghost wide pdtplbtn" data-tplname>${icon("plus", 16)}Spara som eget pass</button>`;
}
function saveTpl(name) {
  const src = dayById(passDone.dayId), id = "tpl-" + Date.now().toString(36);
  const ex = passDone.ex.map(e => { const c = Object.assign({}, e); delete c.done; return c; });
  tpls().push({ id, type: src ? src.type : "push", name, named: true, ex });
  passDone.tplSaved = name; passDone.tplNaming = false;
}
function passDoneView() {
  const d = dayById(passDone.dayId), date = passDone.date;
  if (!d) { passDone = null; return VIEWS[tab](); }
  const w = workoutOn(date, d.id);
  const okSets = w ? Object.values(w.sets).flatMap(a => a.filter(s => s && s.ok)) : [];
  const vol = okSets.reduce((a, s) => a + (+s.kg || 0) * (+s.reps || 0), 0);
  const min = w && w.start && w.end ? Math.max(1, Math.round((w.end - w.start) / 60000)) : null;
  const prs = d.ex.map(x => { const t = topSet(setsOn(date, x.id)), b = bestBefore(x.id, date); return t && b && betterSet(t, b) ? { id: x.id, t, b } : null; }).filter(Boolean);
  const passes = weekSummary(weekStart(date)).passes;
  const stat = (v, l) => `<div><b>${v}</b><span class="muted small">${l}</span></div>`;
  const stats = [min != null ? stat(min, min === 1 ? "minut" : "minuter") : "", stat(okSets.length, "set"), stat(prs.length, prs.length === 1 ? "nytt PB" : "nya PB"),
    vol ? stat(vol >= 1000 ? `${fmtNum(Math.round(vol / 100) / 10)} t` : `${Math.round(vol)} kg`, "total vikt") : ""].filter(Boolean);
  const gain = p => { const dk = (+p.t.kg || 0) - (+p.b.kg || 0); return dk > 0 ? `+${fmtNum(dk)} kg` : `+${(+p.t.reps || 0) - (+p.b.reps || 0)} ${repUnit(p.id)}`; };
  const when = parse(date).toLocaleDateString("sv-SE", { weekday: "long", day: "numeric", month: "long" });
  const sharing = typeof social !== "undefined" && social.profile && social.profile.sharing;
  return `<div class="passdone">
    <div class="pdtop">${confetti()}<span class="pdcheck" aria-hidden="true">${icon("check", 36)}</span><h1>Passet klart!</h1>
      <span class="muted">${esc(d.name)} · ${when}</span><span class="muted small">${passGoal(passes)} den här veckan</span></div>
    <section class="pdstats ${stats.length % 2 ? "odd" : ""}" aria-label="Passet">${stats.join("")}</section>
    ${prs.length ? `<section class="card pdpbs" aria-label="Nya personbästa">${prs.map(p => `<div class="pdpb"><span class="grow col"><b>${esc(EX[p.id].name)}</b>
        <span class="muted small">${fmtSet2({ kg: +p.t.kg || 0, reps: +p.t.reps || 0 }, p.id)}</span></span><span class="pbtag">PB ${gain(p)}</span></div>`).join("")}</section>` : ""}
    ${sharing ? `<label class="card pdshare"><span class="grow col"><b>Dela med vänner</b><span class="muted small">De ser att du kört ${esc(d.name)}, inga vikter</span></span>
      <input type="checkbox" role="switch" class="switch" data-pdshare ${passDone.shared === false ? "" : "checked"} aria-label="Dela passet med vänner"></label>` : ""}
    ${nextTimeCard(d, date)}
    ${tplOffer(d)}
    ${inviteCard()}
    <div class="pdspace"></div>
    <button class="wide bigbtn lightbtn" data-passdoneclose>Klar</button>
    <button class="wide ghost pdundo" data-passreopen="${d.id}">Ångra – passet är inte klart</button></div>`;
}

// Efter passet: vad Driv föreslår till nästa gång, per övning
function nextTimeCard(d, date) {
  const rows = d.ex.filter(x => topSet(setsOn(date, x.id))).map(x => ({ x, t: progressTarget(x, recentTops(x.id, shift(date, 1))) })).filter(r => r.t);
  if (!rows.length) return "";
  const tag = { up: "Uppåt", hold: "Samma", down: "Backa", deload: "Lättare" };
  return `<section class="card pdnext" aria-label="Nästa gång"><div class="klabel">Nästa gång</div>${rows.map(({ x, t }) =>
    `<div class="pdn"><span class="grow col"><b>${esc(EX[x.id].name)}</b><span class="muted small">${fmtTarget(t, x.id)}</span></span><span class="pntag ${t.kind}">${t.kind === "up" ? t.why : tag[t.kind]}</span></div>`).join("")}</section>`;
}
function renderModal() {
  if (modal.cancelPass) return cancelPassSheet(modal.cancelPass);
  if (modal.letter) {
    return `<div class="overlay" data-close><div class="sheet"><div class="row between"><h2>Din vecka</h2><button class="small ghost" data-close>${icon("close", 18)}</button></div>
      ${weekLetter(modal.letter)}</div></div>`;
  }
  if (modal.chart) {
    return `<div class="overlay" data-close><div class="sheet"><div class="row between"><h2>${esc(EX[modal.chart].name)}</h2><button class="small ghost" data-close>${icon("close", 18)}</button></div>
      <div class="klabel" style="margin-top:6px">Bästa set · 12 veckor</div>${chartModal(modal.chart)}</div></div>`;
  }
  if (modal.prof) {
    // Ändra profilen i en ruta i stället för att hoppa ned i listan
    return `<div class="overlay" data-close><div class="sheet profsheet"><div class="row between"><h2>Din profil</h2><button class="small ghost iconbtn" data-close aria-label="Stäng">${icon("close", 18)}</button></div>
      <div class="row"><span class="avatar" aria-hidden="true">${esc(profName().slice(0, 1).toUpperCase())}</span>
        <label class="field grow">Namn<input id="pname" maxlength="40" autocomplete="given-name" value="${esc(profName() === "Du" ? "" : profName())}" placeholder="Ditt namn"></label></div>
      ${sbEnabled ? `<div class="muted small" style="margin-top:6px">Namnet syns för dina vänner.</div>` : ""}
      <button class="primary wide" style="margin-top:12px" data-pnamesave ${social.busy ? "disabled" : ""}>Spara</button>
      ${sbEnabled ? `<h3 class="klabel" style="margin-top:20px">Konto</h3>${accountBody()}` : ""}</div></div>`;
  }
  if (modal.info) {
    const e = EX[modal.info];
    return `<div class="overlay" data-close><div class="sheet">
      <div class="row between"><h2>${esc(e.name)}</h2><button class="small ghost iconbtn" data-close aria-label="Stäng">${icon("close", 18)}</button></div>
      ${figure(modal.info, "big", true)}<div class="muted">${esc(e.muscles)}</div>
      ${gearOf(modal.info) ? `<div class="gearbox"><b>${GEAR[gearOf(modal.info)][0]}</b><div>${GEAR[gearOf(modal.info)][1]}</div></div>` : ""}
      <ol>${e.cues.map(c => `<li>${esc(c)}</li>`).join("")}</ol>
      ${libCtx ? "" : `<button class="wide sg-infoadd" data-sgadd="${modal.info}">${icon("plus", 16)}Lägg till i Dailys eller ett pass</button>`}
      ${mwUrl(modal.info) ? `<a class="mwlink" href="${mwUrl(modal.info)}" target="_blank" rel="noopener">${mwBase(modal.info) ? "Grundövningen på MuscleWiki" : "Mer om övningen på MuscleWiki"} <span aria-hidden="true">↗</span></a>` : ""}</div></div>`;
  }
  return "";
}

// Passtyper att filtrera på, och ord som gör att sökningen hittar dem ("pull" ger alla dragövningar)
const PASS_FILTER = { push: "Push: bröst, axlar, triceps", pull: "Pull: rygg, biceps", legs: "Ben: lår, säte, vader" };
const PASS_WORDS = { push: "push overkropp", pull: "pull overkropp", legs: "legs ben underkropp", core: "core bal" };
const areaLabel = a => PASS_FILTER[a] ? PASS_FILTER[a].split(":")[0] : AREAS[a];

// ---------- Logg ----------
function workoutFor(d) {
  const L = day();
  let w = L.workouts.filter(x => x.dayId === d.id).pop();
  if (!w) L.workouts.push(w = { dayId: d.id, sets: {}, done: false });
  // Klockan i fokusläget: passet räknas från när det startades
  if (!w.start && focus && focus.dayId === d.id && !editDate) w.start = focus.start;
  return w;
}
function setAt(d, exId, i) {
  const w = workoutFor(d);
  w.sets[exId] = w.sets[exId] || [];
  return (w.sets[exId][i] = w.sets[exId][i] || {});
}
// Förra gångens set på samma plats, eller dess sista set om det var färre
const hintSet = (prev, i) => prev ? prev[i] || prev.filter(hasData).pop() || {} : {};

// Målintervall ur "8–10", "5", "10/ben" eller "45 s"
function repRange(r) {
  const nums = String(r || "").match(/\d+/g) || [];
  const lo = +nums[0] || 0;
  return { lo, hi: +(nums[1] || nums[0]) || lo };
}
const weightStep = id => EX[id].hold === "db" ? 2 : EX[id].cat === "legs" || id === "marklyft" ? 5 : 2.5;
// Bättre set: högre vikt, eller samma vikt och fler reps/sekunder
const betterSet = (a, b) => !b || (+a.kg || 0) > (+b.kg || 0) || ((+a.kg || 0) === (+b.kg || 0) && (+a.reps || 0) > (+b.reps || 0));
const topSet = sets => sets.filter(hasData).reduce((best, x) => betterSet(x, best) ? x : best, null);

// Bästa set från de senaste gångerna övningen gjordes före ett datum, senaste först
function recentTops(exId, before, n = 3) {
  const out = [];
  for (const d of Object.keys(S.log).filter(x => x < before).sort().reverse()) {
    const t = topSet(setsOn(d, exId));
    if (t) { out.push(t); if (out.length >= n) break; }
  }
  return out;
}
// Nästa mål med dubbel progression: nådde du toppen av intervallet höjs vikten och reps börjar om
// nerifrån, annars siktar du på en rep (eller fem sekunder) till. Missar du botten av intervallet
// två gånger på samma vikt backar vikten ett steg; står du still tre gånger blir det ett lättare
// pass (−10 %) innan det går uppåt igen. kind: up, hold, down eller deload.
function progressTarget(ex, tops) {
  const top = tops[0];
  if (!top) return null;
  const kg = +top.kg || 0, reps = +top.reps || 0, { lo, hi } = repRange(ex.reps), step = weightStep(ex.id);
  if (isTimed(ex.id)) return { kg, reps: reps + 5, why: "+5 s", kind: "up" };
  if (EX[ex.id].bw && !kg) return { kg: 0, reps: reps + 1, why: "+1 rep", kind: "up" };
  if (lo && reps < lo && kg > 0) {
    const prev = tops[1];
    if (prev && (+prev.kg || 0) === kg && (+prev.reps || 0) < lo && kg > step) return { kg: kg - step, reps: lo, why: `−${fmtNum(step)} kg`, kind: "down" };
    return { kg, reps: lo, why: "samma vikt", kind: "hold" };
  }
  if (kg > 0 && tops.length >= 3 && tops.slice(0, 3).every(t => (+t.kg || 0) === kg) && reps <= (+tops[2].reps || 0) && !(hi && reps >= hi)) {
    const d = Math.max(step, Math.round(kg * 0.1 / step) * step);
    return { kg: kg - d, reps: hi || reps, why: "lättare pass", kind: "deload" };
  }
  if (hi && reps >= hi) return { kg: kg + step, reps: lo || reps, why: `+${fmtNum(step)} kg`, kind: "up" };
  return { kg, reps: hi ? Math.min(reps + 1, hi) : reps + 1, why: "+1 rep", kind: "up" };
}
function todayTarget(ex) {
  const tops = recentTops(ex.id, logDate());
  if (!tops.length) { const t = topSet(lastSets(ex.id) || []); if (t) tops.push(t); }
  return progressTarget(ex, tops);
}
const fmtTarget = (t, id) => fmtSet2({ kg: +t.kg || 0, reps: t.reps }, id);
// Exempelvärden för ett set: dagens mål om det finns, annars förra gångens set
function setHint(ex, i) {
  const t = todayTarget(ex);
  const h = t ? { kg: t.kg || "", reps: t.reps } : hintSet(lastSets(ex.id), i);
  // En vikt man ställt in för övningen i passet gäller som startvikt
  return +ex.kg ? { ...(h || {}), kg: +ex.kg } : h;
}

// Bästa set före den här veckan, för att kunna säga när man slår PB (personbästa)
function bestBefore(exId, date) {
  let best = null;
  for (const d of Object.keys(S.log)) {
    if (d >= date) continue;
    const t = topSet(setsOn(d, exId));
    if (t && betterSet(t, best)) best = t;
  }
  return best;
}
// Kollar ett nyss avbockat set mot förra veckan och mot allt tidigare
const toasted = new Set();
function checkRecord(exId, s) {
  if (!hasData(s) || toasted.has(exId)) return;
  const ws = weekStart(logDate()), prevWeek = exWeek(exId, shift(ws, -7)), ever = bestBefore(exId, ws);
  const set = fmtSet2({ kg: +s.kg || 0, reps: +s.reps || 0 }, exId);
  if (ever && betterSet(s, ever)) toast(`Nytt PB i ${EX[exId].name}: ${set}`);
  else if (prevWeek && betterSet(s, prevWeek)) toast(`Bättre än förra veckan i ${EX[exId].name}: ${set}`);
  else return;
  toasted.add(exId);
}
function toast(msg) {
  const el = document.createElement("div");
  el.className = "toast";
  el.setAttribute("role", "status");
  // Överst på skärmen, så att den aldrig hamnar över knapparna längst ned
  el.innerHTML = `<span class="toastic" aria-hidden="true">${icon(/^(Högst|Skriv|Kunde)/.test(msg) ? "info" : "check", 22)}</span><span></span>`;
  el.lastChild.textContent = msg;
  document.body.appendChild(el);
  // Ett nytt besked ersätter det förra
  document.querySelectorAll(".toast").forEach(t => t !== el && t.remove());
  setTimeout(() => el.classList.add("out"), 1100);
  setTimeout(() => el.remove(), 1600);
}

// En knapp som svarar själv: grön med en bock en kort stund, sedan som förut. Ritas inte om.
function flashBtn(el, label) {
  if (!el || el.classList.contains("flashed")) return;
  const html = el.innerHTML;
  el.classList.add("flashed");
  el.innerHTML = label ? `${icon("check", 20)}<span>${esc(label)}</span>` : icon("check", 18);
  setTimeout(() => { if (el.isConnected) { el.classList.remove("flashed"); el.innerHTML = html; } }, 1300);
}
// Efter omritning: samma knapp hittas igen med en väljare
const flashSel = (sel, label) => flashBtn(document.querySelector(sel), label);
// Fel visas vid fältet, inte som ett besked
function fieldError(input, msg) {
  if (!input) return toast(msg);
  input.classList.add("bad");
  input.setAttribute("aria-invalid", "true");
  // I en etikett hamnar felet sist i den, annars under fältets rad
  const field = input.closest(".field"), at = field || input.closest(".finput, .row") || input;
  let e = field ? field.querySelector(".ferr") : at.nextElementSibling;
  if (!e || !e.classList.contains("ferr")) { e = document.createElement("div"); e.className = "ferr"; e.setAttribute("role", "alert"); if (field) field.append(e); else at.after(e); }
  e.innerHTML = `${icon("info", 16)}<span></span>`;
  e.lastChild.textContent = msg;
  input.focus();
  input.addEventListener("input", () => { input.classList.remove("bad"); input.removeAttribute("aria-invalid"); e.remove(); }, { once: true });
}

// Veckans plus: hur många övningar som gått upp, stått still eller gått ned mot förra veckan
function weekPlus(ws) {
  const prevWs = shift(ws, -7), res = { plus: 0, same: 0, minus: 0, ids: [] };
  const ids = new Set();
  for (const d of weekDates(ws)) {
    for (const id of exIdsOn(d)) if (EX[id]) ids.add(id);
  }
  for (const id of ids) {
    const c = exWeek(id, ws), p = exWeek(id, prevWs);
    if (!c || !p) continue;
    if (betterSet(c, p)) { res.plus++; res.ids.push(id); }
    else if (betterSet(p, c)) res.minus++;
    else res.same++;
  }
  return res;
}
// Veckor i rad med fler plus än minus, räknat från förra veckan (och den här om den redan är i plus)
function plusStreak() {
  let ws = weekStart(TODAY), n = 0;
  const now = weekPlus(ws);
  if (now.plus > now.minus) n++;
  for (ws = shift(ws, -7); ; ws = shift(ws, -7)) {
    const r = weekPlus(ws);
    if (!(r.plus > r.minus)) break;
    n++;
  }
  return n;
}

// Ett avbockat set med tomma fält får exempelvärdena: förra gångens set, annars målet
// (vid ett intervall som 8–10 det lägsta värdet)
// Vikten från ett tidigare set idag följer med till nästa set, om inget annat skrivits där
function liveHint(d, ex, i) {
  // I efterhand föreslås det som faktiskt gjordes närmast före (eller efter), utan höjning
  const past = editDate && hintSet(lastSets(ex.id), i);
  const h = past && hasData(past) ? { kg: past.kg, reps: past.reps } : { ...setHint(ex, i) };
  const w = workoutOn(logDate(), d.id), sets = (w && w.sets[ex.id]) || [];
  const kgs = [];   // vikten i tidigare set, närmast först
  for (let j = i - 1; j >= 0 && kgs.length < 2; j--) if (sets[j] && sets[j].kg !== undefined && sets[j].kg !== "") kgs.push(+sets[j].kg);
  if (kgs.length) h.kg = kgs[0];
  // Ökade man från setet innan (t.ex. +0,5 eller +1 kg) föreslås samma ökning igen
  if (kgs.length === 2 && kgs[0] > kgs[1] && kgs[0] - kgs[1] <= 5) h.kg = Math.round((2 * kgs[0] - kgs[1]) * 100) / 100;
  // Reps följer med från setet före på samma sätt; ett set man själv ställt in behåller sitt eget värde
  for (let j = i - 1; j >= 0; j--) if (sets[j] && sets[j].reps !== undefined && sets[j].reps !== "") { h.reps = sets[j].reps; break; }
  if ((h.reps === undefined || h.reps === "" || !+h.reps) && typeof repRange === "function") h.reps = repRange(ex.reps).lo || h.reps;
  return h;
}
// Rimliga gränser, så att ett felskrivet tal inte förstör statistiken
const setMax = (exId, f) => f === "kg" ? 500 : isTimed(exId) ? 3600 : 300;
const clampSet = (exId, f, v) => Math.min(setMax(exId, f), Math.max(0, v));

function fillFromHint(d, exId, i) {
  const ex = d.ex.find(x => x.id === exId);
  const s = setAt(d, exId, i), prev = liveHint(d, ex, i);
  const target = parseInt(String(ex && ex.reps || ""), 10);
  if (s.reps === undefined || s.reps === "") s.reps = +prev.reps || (target > 0 ? target : "");
  if ((s.kg === undefined || s.kg === "") && +prev.kg) s.kg = +prev.kg;
}

// Passet räknas som klart när alla övningar är avbockade
// Övningar som bytts ut bara för ett pass läggs tillbaka i passet. Setten på den nya övningen ligger kvar i loggen.
function restoreSwaps(d, w) {
  if (typeof undoPlan === "function") undoPlan(d, w);   // plats och kort pass
  if (!w.swap) return;
  if (d) for (const s of w.swap.slice().reverse()) {
    const i = d.ex.findIndex(x => x.id === s.id);
    if (i >= 0) { const o = Object.assign({}, s.orig); if (d.ex[i].ss) o.ss = true; else delete o.ss; d.ex[i] = o; }
  }
  delete w.swap;
}
// Övningar som lagts till bara för ett pass tas bort ur passet igen
function dropAdded(d, w) {
  if (!w.added) return;
  if (d) d.ex = d.ex.filter(x => !w.added.includes(x.id));
  delete w.added;
}
// Övningar som tagits bort bara för ett pass läggs tillbaka på sin plats i passet
function restoreRemoved(d, w) {
  if (!w.removed) return;
  if (d) for (const r of w.removed.slice().reverse()) {
    if (d.ex.some(x => x.id === r.entry.id)) continue;
    const i = Math.min(r.idx, d.ex.length);
    d.ex.splice(i, 0, Object.assign({}, r.entry));
    if (i > 0 && r.prevSs) d.ex[i - 1].ss = true;
  }
  delete w.removed;
}
// Byten från tidigare dagar som aldrig sparades läggs också tillbaka
function restoreOldSwaps() {
  for (const [date, L] of Object.entries(S.log || {})) if (date < TODAY) for (const w of L.workouts || []) {
    if (w.swap || w.pswap || w.premoved || w.psets) restoreSwaps(dayById(w.dayId), w);
    if (w.added) dropAdded(dayById(w.dayId), w);
    if (w.removed) restoreRemoved(dayById(w.dayId), w);
  }
}
function syncDone(d) {
  const w = workoutOn(logDate(), d.id);
  // Ett fritt pass (inget schema) blir klart först när man trycker Avsluta: man lägger till övningar under tiden
  if (w && d.id !== "fritt") w.done = d.ex.length > 0 && d.ex.every(x => exDone(w, x));
}

function saveSetup() {
  const back = S.setupDone ? setupFrom : null;
  const weekdays = draft.weekdays.slice().sort((a, b) => a - b);
  S.plan = { program: draft.program, count: draft.free ? draft.count : draft.days.length, mode: draft.mode, weekdays, days: draft.days, ...(draft.free ? { free: true, ...(draft.motionOnly ? { motionOnly: true } : {}) } : {}) };
  // Har man hoppat över kalorimålet påminner Kost om att ställa in det
  if (!S.setupDone && S.profileSet !== true) S.profileSet = false;
  if (!S.setupDone) S.tourAsked = false;   // nya användare erbjuds rundturen på Hem
  S.setupDone = true;
  draft = null;
  // Ändrat upplägg: tillbaka dit man kom ifrån (Träna, Profil eller Hem)
  tab = back && back !== "upplagg" ? back : "idag";
}

// ---------- Händelser ----------
document.addEventListener("click", ev => {
  // Tryck på en punkt i grafen visar dess värde
  const pt = ev.target.closest && ev.target.closest("[data-pt]");
  if (pt) {
    document.querySelectorAll("[data-pt].sel").forEach(g => g.classList.remove("sel"));
    pt.classList.add("sel");
    const svg = pt.closest("svg");
    const r = document.getElementById((svg && svg.dataset.readout) || "readout");
    if (r) r.textContent = pt.dataset.label;
    return;
  }
  const t = ev.target.closest("button, input[type=checkbox], .overlay");
  if (!t || t.disabled) return;
  if (t.classList.contains("overlay") && ev.target !== t) return;   // klick inne i rutan
  const ds = t.dataset, prevTab = tab;
  if (ds.homeactivity !== undefined) { openAct(logDate(),null,""); render(); return; }
  if (ds.close !== undefined) { modal = null; render(); return; }
  if (ds.opentest !== undefined) {
    try { localStorage.setItem("driv-dev", "1"); } catch (e) { /* blockerad lagring */ }
    location.href = `${location.pathname}?test`;
    return;
  }
  if (ds.editprof !== undefined) { modal = { prof: true }; render(); return; }
  if (ds.pnamesave !== undefined) {
    const name = ($("pname").value || "").trim();
    if (!name) { fieldError($("pname"), "Skriv ett namn."); return; }
    S.name = name; save(); modal = null; render(); toast("Namnet är sparat");
    if (sbEnabled && account.step === "in" && social.loaded && !social.error)
      socialAction(() => socialRpc("driv_profile_save", { p_name: name, p_sharing: social.profile ? social.profile.sharing : true }));
    return;
  }
  if (ds.info) { modal = { info: ds.info }; render(); return; }
  if (ds.chart) { modal = { chart: ds.chart }; render(); return; }
  if (ds.letter) { modal = { letter: ds.letter }; render(); return; }
  // Lägg till och byt övning sker i det gemensamma övningsbiblioteket (muskelsok.js)
  if (ds.openpick) { modal = null; openLibrary({ kind: isDailyT(ds.openpick) ? "daily" : "workout", target: ds.openpick, ...(ds.openpick.startsWith("dag:") ? { today: ds.dlahead !== "true" } : {}) }); render(); return; }
  if (ds.swap) { exSheet = null; openLibrary({ kind: isDailyT(ds.swap) ? "daily" : "workout", target: ds.swap, replace: +ds.idx }); render(); return; }
  if (ds.askai !== undefined) { askClaude(); return; }
  if (ds.tplname !== undefined && passDone) { passDone.tplNaming = true; render(); const f = $("tplname"); if (f) { f.focus(); f.select(); } return; }
  if (ds.tplcancel !== undefined && passDone) { passDone.tplNaming = false; render(); return; }
  if (ds.tplsave !== undefined && passDone) { const f = $("tplname"); saveTpl((f && f.value.trim()) || dayById(passDone.dayId).name); save(); render(); toast("Sparat som eget pass"); return; }
  if (ds.passdoneclose !== undefined) { passDone = null; tab = "idag"; render(); window.scrollTo(0, 0); return; }
  if (ds.tab) {
    if (typeof fixPass !== "undefined") fixPass = null;
    if (ds.tab === "vanner" && tab !== "vanner") vannerBack = tab;
    if (ds.tab === "vagning" && tab !== "vagning") { vikBack = tab; wDraft = null; wDate = null; }
    passDone = null;
    // Under passet: Träna visar översikten (passet fortsätter i bakgrunden); från en annan flik tar Träna dig tillbaka till passet
    if (ds.tab === "pass" && focus) focus.suspended = prevTab === "pass" && !focus.suspended && !editing && !libCtx && !editDate;
    tab = ds.tab; editing = false; dailyEditing = false; draft = null; editDate = null; histDay = null;
    chosenDay = null; passOpen = false; exLib = null; kostDay = false; mealPage = null; foodSheet = null; foodItem = null; recipeOpen = null; recipeEdit = null;
    editSnap = null; exSheet = null; ordna = false; trSheet = null;
    if (ds.popen) profOpen = ds.popen;
    if (tab === "upplagg") setupFrom = prevTab;
  }
  else if (ds.themeSet) setTheme(ds.themeSet);
  else if (ds.figureSet) S.figure = ds.figureSet;
  else if (ds.psec !== undefined) { profOpen = ds.psec || null; window.scrollTo(0, 0); }
  else if (ds.go) { tab = ds.go; if (ds.day) chosenDay = ds.day; if (tab === "kost") { mealPage = null; foodSheet = null; foodItem = null; } }
  else if (ds.pick) { chosenDay = ds.pick; passOpen = true; if (!editDate) window.scrollTo(0, 0); }
  else if (ds.edit !== undefined) {
    editing = !editing;
    if (editing) startEdit(currentPassDay()); else { editSnap = null; exSheet = null; ordna = false; if (typeof leaveEdit === "function") leaveEdit(); }
    window.scrollTo(0, 0);
  }
  // Övningarna ändras bara i Träna; från Hem kommer man dit med passet öppet för ändring
  else if (ds.editpass) { tab = "pass"; chosenDay = ds.editpass; passOpen = true; editing = true; editDate = null; startEdit(dayById(ds.editpass)); window.scrollTo(0, 0); }
  else if (ds.ok && ds.w !== undefined) {
    // Uppvärmning: inga rekord, ingen vila; nästa set väljs
    const d = currentPassDay(), ex = d.ex.find(x => x.id === ds.ok), s = warmAt(d, ds.ok, +ds.i);
    s.ok = !s.ok;
    if (s.ok && ex) { const h = warmHint(d, ex, +ds.i); if (s.reps === undefined || s.reps === "") s.reps = h.reps; if ((s.kg === undefined || s.kg === "") && +h.kg) s.kg = h.kg; }
    if (focus && !editDate && !focus.suspended) focus.sel = null;
    if (s.ok) setFeedback(d, ds.ok, s, { warm: true });
  }
  else if (ds.ok) {
    const d = currentPassDay(), s = setAt(d, ds.ok, +ds.i);
    s.ok = !s.ok;
    const idx = d.ex.findIndex(x => x.id === ds.ok), inRound = s.ok && ssNext(d, idx, +ds.i) != null;
    // I ett superset vilar man först när varvet är klart
    const wk = workoutFor(d), nd = exo0 => Math.max(1, +((wk.drops || {})[exo0.id]) || 1);
    const exo = d.ex[idx], toDrop = exo && exo.last === "drop" && +ds.i >= exo.sets - 1 && +ds.i < exo.sets - 1 + nd(exo);   // dropen körs direkt, utan vila   // dropen körs direkt, utan vila
    if (s.ok) { fillFromHint(d, ds.ok, +ds.i); checkRecord(ds.ok, s); if (!editDate && !fixPass && !inRound && !toDrop) startRest(ds.ok); }
    syncDone(d);
    // Korrigera: passet är redan sparat och förblir det
    if (fixPass) { const fw = workoutOn(logDate(), d.id); if (fw) fw.done = true; }
    const from = focus && focus.idx;
    if (s.ok) focusAfterSet(d, idx, +ds.i);
    if (s.ok) setFeedback(d, ds.ok, s, { from, rest: !editDate && !inRound && !toDrop, inRound, drop: toDrop });
  }
  else if (ds.exok) {
    const d = currentPassDay(), ex = d.ex.find(x => x.id === ds.exok);
    const val = !exDone(workoutOn(logDate(), d.id), ex);
    for (let i = 0; i < ex.sets; i++) {
      setAt(d, ex.id, i).ok = val;
      if (val) fillFromHint(d, ex.id, i);
    }
    if (val) checkRecord(ex.id, topSet(workoutOn(logDate(), d.id).sets[ex.id] || []) || {});
    syncDone(d);
  }
  else if (ds.fillall) {
    // Hela passet i efterhand: varje tomt fält får förslaget och alla set bockas av
    const d = dayById(ds.fillall);
    for (const ex of d.ex) for (let i = 0; i < ex.sets; i++) { fillFromHint(d, ex.id, i); const st = setAt(d, ex.id, i); if (hasData(st)) st.ok = true; }
    syncDone(d);
  }
  else if (ds.finish) {
    const w = workoutFor(dayById(ds.finish));
    // I efterhand räknas set med ifyllda värden som gjorda när passet sparas
    if (editDate && !w.done) for (const arr of Object.values(w.sets)) for (const st of arr) if (st && hasData(st)) st.ok = true;
    // Avsluta från fokusläget ska aldrig öppna ett redan automatiskt sparat pass igen.
    w.done = ds.focusend !== undefined ? true : !w.done;
    if (w.done) {
      // Passet som det faktiskt kördes (med byten och tillagda övningar), om man vill spara det som mall
      var ranEx = JSON.parse(JSON.stringify(dayById(ds.finish).ex));
      restoreSwaps(dayById(ds.finish), w);
      if (w.start && !editDate) w.end = Date.now();
      // Historiska loggar ska inte avbryta vilan i ett pågående pass.
      if (!focus || (!editDate && focus.dayId === ds.finish)) stopRest();
    }
    shareWorkout(dayById(ds.finish), logDate(), w.done);
    // Ett sparat pass visar skärmen Pass klart; i efterhand går man tillbaka till dagen i Historik
    if (w.done && editDate) { histDay = editDate; editDate = null; tab = "historik"; }
    else if (w.done) { passDone = { dayId: ds.finish, date: logDate(), ex: ranEx }; tab = "idag"; buzzDone(); if (typeof track === "function") track("pass_klart"); }
  }
  // Uppvärmning under passet: ett lättare set läggs före arbetsseten och blir det man står på
  // Dropset: en drop till, ytterligare ca 25 % lättare
  else if (ds.dropmore) {
    const d = currentPassDay(), w = workoutFor(d);
    w.drops = w.drops || {}; w.drops[ds.dropmore] = (+w.drops[ds.dropmore] || 1) + 1;
    if (focus) focus.sel = null;
    if (typeof stopRest === "function") stopRest();   // dropen körs direkt, utan vila
  }
  else if (ds.warmadd) {
    const d = currentPassDay(), ex = d.ex.find(x => x.id === ds.warmadd);
    ex.warm = Math.min(5, (+ex.warm || 0) + 1);
    if (focus) focus.sel = null;
  }
  else if (ds.warmdel) {
    // Ett uppvärmningsset tas bort (× i rutan tar just det, Mer tar det sista), med det som eventuellt loggats i det
    const d = currentPassDay(), ex = d.ex.find(x => x.id === ds.warmdel), n = Math.max(0, (+ex.warm || 0) - 1), w = workoutFor(d);
    const at = ds.wi != null ? +ds.wi : n;
    if (n) ex.warm = n; else delete ex.warm;
    if (w && w.warm && w.warm[ex.id]) { const a = w.warm[ex.id]; a.splice(at, 1); w.warm[ex.id] = a.slice(0, n); if (!n) delete w.warm[ex.id]; }
    if (focus) focus.sel = null;
    focusMore = false;
  }
  else if (ds.setcount) {
    const d = currentPassDay(), ex = d.ex.find(x => x.id === ds.ex);
    ex.sets = Math.max(1, ex.sets + +ds.setcount);
    syncDone(d);
  }
  else if (ds.dcheck) tickDailySet(ds.dcheck);
  else if (ds.dedit !== undefined) dailyEditing = dailyEditing === true ? false : true;
  else if (ds.letterclose) S.letterSeen = ds.letterclose;
  else if (ds.showweight !== undefined) S.hideWeight = !t.checked;
  else if (ds.wsave !== undefined) {
    const date = ds.wdate || logDate(), inp = $("wkg");
    // Sidan Vikt har en linjal (wDraft); vägning i efterhand i Historik har ett fält
    if (!logWeight(inp ? +String(inp.value).replace(",", ".") : rulGet("wlog"), date)) { if (inp) fieldError(inp, "Skriv vikten i kg, till exempel 80,5"); return; }
    weightEditing = false; wDraft = null; wDate = null;
    toast(`Vikt sparad: ${fmtNum(weights()[date])} kg`);
  }
  else if (ds.wedit !== undefined) weightEditing = true;
  else if (ds.wrange) wRange = +ds.wrange;
  else if (ds.wtarget) {
    const p = S.profile, last = latestWeight();
    if (ds.wtarget === "clear") delete p.targetWeight;
    else if (ds.wtarget === "set") p.targetWeight = Math.round(((last ? last.kg : p.weight) + (p.goal === "cut" ? -5 : p.goal === "bulk" ? 3 : 0)) * 2) / 2;
    else p.targetWeight = Math.max(30, Math.min(250, Math.round((p.targetWeight + +ds.wtarget) * 2) / 2));
  }
  // Löpning bockas av genom att fylla i km eller minuter; bocken leder dit
  else if (ds.runcheck) {
    if (!dailyDone(logDate(), ds.runcheck)) { const k = document.querySelector(`[data-run="${ds.runcheck}"][data-f="km"]`); if (k) k.focus(); }
    else toast("Klar. Ändra km eller minuter om det behövs.");
    return;
  }
  else if (ds.resttoggle !== undefined) S.rest = Object.assign({}, restSettings(), { on: t.checked });
  else if (ds.dailysav !== undefined) { S.noDailys = !t.checked; toast(t.checked ? "Dailys är på" : "Dailys är avstängt"); }
  else if (ds.sendcode !== undefined) { sendLoginCode(); return; }
  else if (ds.oauth) { signInWithProvider(ds.oauth); return; }
  else if (ds.fbsend !== undefined) { sendFeedback(); return; }
  else if (ds.fbagain !== undefined) { feedback.sent = false; feedback.msg = ""; }
  else if (ds.verifycode !== undefined) { verifyLoginCode(); return; }
  else if (ds.welcomelogin !== undefined) { welcomeLogin = ds.welcomelogin || null; account.msg = ""; if (welcomeLogin) welcomeAgain = false; }
  else if (ds.gokonto !== undefined) {
    // Skapa konto eller logga in: profilsidan med inloggningen, och fokus i e-postfältet
    meBack = tab; tab = "minprofil"; welcomeLogin = "login"; account.msg = "";
    render(); window.scrollTo(0, 0);
    const f = $("acctemail"); if (f) f.focus();
    return;
  }
  else if (ds.goalpick) { S.profile.goal = ds.goalpick; S.profileSet = true; }
  else if (ds.nudgelater !== undefined) S.nudgeUntil = shift(TODAY, 14);
  else if (ds.installlater !== undefined) S.installUntil = shift(TODAY, 30);
  else if (ds.install !== undefined) {
    if (installEvt) installEvt.prompt().catch(() => {});
    installEvt = null;
  }
  else if (ds.changeemail !== undefined) { account.step = "email"; account.msg = ""; }
  else if (ds.signout !== undefined) { signOut(); return; }
  else if (ds.delacct !== undefined) {
    if (!account.confirmDelete) { account.confirmDelete = true; render(); return; }
    account.confirmDelete = false;
    socialRpc("driv_delete_me").then(async () => {
      await signOut();
      account.msg = "Kontot är raderat. En lokal säkerhetskopia finns kvar på den här enheten.";
      render();
    }, () => { account.msg = "Kunde inte radera kontot just nu. Försök igen."; render(); });
    return;
  }
  else if (ds.remcal !== undefined) {
    const time = (S.reminder && S.reminder.time) || "20:00";
    saveFile("driv-dailys.ics", reminderIcs(time), "text/calendar");
    return;
  }
  else if (ds.remperm !== undefined) {
    Notification.requestPermission().then(p => {
      S.reminder = Object.assign({ time: "20:00" }, S.reminder, { notify: p === "granted" });
      save(); render();
    });
    return;
  }
  else if (ds.remnotify !== undefined) S.reminder = Object.assign({ time: "20:00" }, S.reminder, { notify: t.checked });
  else if (ds.delmeal) S.meals.splice(+ds.delmeal, 1);
  else if (ds.delfood) day().food.splice(+ds.delfood, 1);
  else if (ds.xdel) { exList(ds.xdel).splice(+ds.idx, 1); exSheet = null; }
  else if (ds.mcadd) exList(ds.t).push(exEntry(ds.mcadd));
  else if (ds.mv) {
    const list = exList(ds.t), i = +ds.idx, j = i + +ds.mv;
    [list[i], list[j]] = [list[j], list[i]];
  }
  else if (ds.ss) { const e = exList(ds.ss)[+ds.idx]; if (e.ss) delete e.ss; else e.ss = true; }
  else if (ds.count && draft && draft.free) draft.count = Math.max(1, Math.min(7, +ds.count));
  else if (ds.count) {
    const extra = draft.days.filter(d => d.extra).length;
    draft.count = Math.max(1, Math.min(7 - extra, +ds.count));
    draft.days = planDays(draft.program, draft.count, draft.days);
    if (draft.weekdays.length !== draft.days.length) draft.weekdays = DEFAULT_WEEKDAYS[draft.days.length].slice();
  }
  else if (ds.mode) draft.mode = ds.mode;
  else if (ds.progtoggle !== undefined) progOpen = !progOpen;
  else if (ds.prog) {
    draft.program = ds.prog;
    if (S.setupDone) progOpen = false;
    const c = counts(ds.prog);
    if (!c.includes(draft.count)) draft.count = c.includes(3) ? 3 : c[0];
    draft.count = Math.min(draft.count, 7 - draft.days.filter(d => d.extra).length);
    draft.days = planDays(draft.program, draft.count, draft.days);
    if (draft.weekdays.length !== draft.days.length) draft.weekdays = DEFAULT_WEEKDAYS[draft.days.length].slice();
  }
  else if (ds.wd) {
    const i = +ds.wd, w = draft.weekdays;
    if (w.includes(i)) w.splice(w.indexOf(i), 1);
    else if (w.length < draft.days.length) w.push(i);
  }
  else if (ds.savesetup !== undefined) { saveSetup(); onb = 0; daysOpen = false; progOpen = false; }
  else if (ds.cancelsetup !== undefined) { draft = null; tab = setupFrom || "profil"; }
  else if (ds.week) weekOffset = Math.min(0, weekOffset + +ds.week);
  // Klar: tillbaka till Historik, eller till idag om dagen valdes i Kosts veckoremsa
  else if (ds.editdone !== undefined && kostDay && tab === "kost") { editDate = null; kostDay = false; closeMealEditor(); }
  else if (ds.editdone !== undefined) { if (tab === "kost") closeMealEditor(); histDay = editDate; editDate = null; tab = "historik"; chosenDay = null; }
  else if (ds.export !== undefined) { exportData(); return; }
  else if (ds.import !== undefined) { document.getElementById("importfile").click(); return; }
  else if (ds.reset !== undefined) {
    if (!confirmReset) { confirmReset = true; render(); return; }
    S = freshState(); tab = "upplagg"; draft = null; onb = 0; welcomeAgain = true;
  }
  else return;
  confirmReset = false;
  save();
  render();
  // En ny flik börjar högst upp
  if (tab !== prevTab) window.scrollTo(0, 0);
  // En utfälld rad längst ned rullas upp så att innehållet syns ovanför flikraden

});

document.addEventListener("change", ev => {
  const t = ev.target, ds = t.dataset;
  if (ds.set) {
    const d = currentPassDay(), v = t.value === "" ? "" : clampSet(ds.set, ds.f, +t.value || 0);
    if (v !== "" && v !== +t.value) {
      t.value = v;
      toast(`Högst ${setMax(ds.set, ds.f)} ${ds.f === "kg" ? "kg" : isTimed(ds.set) ? "sekunder" : "reps"}`);
    }
    (ds.w !== undefined ? warmAt(d, ds.set, +ds.i) : setAt(d, ds.set, +ds.i))[ds.f] = v;
    // Senare set utan egen vikt eller egna reps visar det nya värdet som förslag
    const ex = d.ex.find(x => x.id === ds.set);
    if ((ds.f === "kg" || ds.f === "reps") && ex && ds.w === undefined) for (const inp of document.querySelectorAll(`[data-set="${ds.set}"][data-f="${ds.f}"]:not([data-w])`)) {
      const k = +inp.dataset.i > +ds.i && liveHint(d, ex, +inp.dataset.i)[ds.f];
      if (k) inp.placeholder = k;
    }
    save();
    return;   // ingen omritning, så att fokus stannar kvar i fältet
  }
  if (ds.run) { const L = day(); L.dailies[ds.run] = Object.assign({}, L.dailies[ds.run], { [ds.f]: +t.value || 0 }); }
  else if (ds.weighday !== undefined) S.weighDay = +t.value;
  else if (ds.prof) { S.profile[ds.prof] = ds.prof === "sex" || ds.prof === "goal" ? t.value : +t.value; S.profileSet = true; }
  else if (ds.passname) {
    const d = dayById(ds.passname);
    if (d) { d.name = t.value.trim() || d.name; d.named = true; }
  }
  else if (ds.dayname) {
    const d = draft.days[+ds.dayname];
    d.name = t.value.trim() || d.name;
    d.named = true;
  }
  else if (ds.ed) { const ex = exList(ds.t)[+ds.ed]; ex[ds.f] = ds.f === "sets" ? Math.max(1, +t.value || 1) : t.value; }
  else if (t.id === "override") S.kcalOverride = +t.value || null;
  else if (t.id === "restcompound" || t.id === "restiso") {
    S.rest = Object.assign({}, restSettings(), { [t.id === "restiso" ? "iso" : "compound"]: Math.max(10, Math.min(600, +t.value || 60)) });
  }
  else if (t.id === "remtime") S.reminder = Object.assign({}, S.reminder, { time: t.value || "20:00" });
  else if (t.id === "importfile" && t.files[0]) {
    t.files[0].text().then(txt => {
      try {
        const data = JSON.parse(txt);
        S = data.v === 2 ? normalize(Object.assign(freshState(), data)) : migrateV1(data);
        importMsg = "Importerat.";
        save();
      } catch (e) { importMsg = "Kunde inte läsa filen. Välj en JSON-fil som exporterats från appen."; }
      render();
    });
    return;
  }
  else return;
  save();
  render();
});

// Matloggen räknas ut medan man skriver; egna värden i kcal/protein skrivs inte över
const $ = id => document.getElementById(id);
async function askClaude(logAfter = false) {
  const text = $("fname").value.trim(), out = $("fpreview");
  if (!text || !cloud.sample) return;
  out.textContent = "Räknar ut…";
  try {
    const r = await cloud.sample.json(
      `Uppskatta energi och protein för det här som en person i Sverige har ätit: "${text}". ` +
      `Anta vanliga svenska portionsstorlekar där mängd saknas. Svara bara med JSON: ` +
      `{"kcal": heltal, "protein": heltal i gram, "tolkning": "kort beskrivning på svenska av mängderna du antog"}`,
      { modelTier: "quick" });
    out.innerHTML = `<div class="drow"><div class="grow"><b>${esc(text)}</b><div class="muted small">Claude: ${esc(r.tolkning || text)} · ${Math.round(+r.kcal || 0)} kcal · ${Math.round(+r.protein || 0)} g protein</div></div></div>`;
    S.learned = S.learned || {};
    S.learned[norm(text)] = { kcal: Math.round(+r.kcal || 0), protein: Math.round(+r.protein || 0) };
    save();
    if (logAfter) {
      const meal = foodSheet ? foodSheet.meal : currentMeal();
      logFood({ name: text, kcal: +r.kcal || 0, protein: +r.protein || 0 }, meal);
      foodSheet = null; mealPage = meal;
      save();
      render();
    } else updateFoodBtn();
  } catch (e) {
    out.textContent = e && e.code === "not_granted"
      ? "Claude får inte användas här. Fyll i kcal själv."
      : "Kunde inte räkna ut just nu. Fyll i kcal själv eller försök igen.";
  }
}

document.addEventListener("input", ev => {
  const t = ev.target;
  if (t.id === "fname") foodPreview();
  else if (["fkcal", "fprot", "ffat", "ffiber"].includes(t.id)) updateFoodBtn();
});

restoreOldSwaps();
render();
if (typeof trackWeek === "function") trackWeek();   // anonym: en signal per enhet och vecka
connectCloud();
connectSupabase();
remindIfDue();
document.addEventListener("visibilitychange", () => {
  if (document.visibilityState !== "visible") return;
  if (refreshToday()) render();
  if (account.step === "in") connectSupabase();
});
// Ett tryck efter midnatt visar först den nya dagen, så att inget loggas på gårdagen
document.addEventListener("click", ev => {
  if (refreshToday()) { ev.stopPropagation(); ev.preventDefault(); render(); }
}, true);
setInterval(() => {
  const typing = document.activeElement && /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName);
  if (document.visibilityState === "visible" && !typing && refreshToday()) render();
}, 60000);

// ---------- Testläge ----------
// Ett band överst med exempeldata, börja om och lämna. Allt gäller bara testdatan.
// Fyller på de senaste 20 dagarna: bara det som saknas en dag (pass, mat, dailys, aktivitet), så att en kopia av
// den riktiga datan behåller allt den har. Vikter läggs till där det inte finns någon vägning.
function seedDemo() {
  if (!S.setupDone) { ensureDraft(); saveSetup(); }
  const D = S.plan.days.filter(d => d.ex && d.ex.length);
  let n = 0;
  for (let k = 1; k <= 20; k++) {
    const date = shift(TODAY, -k), L = S.log[date] || (S.log[date] = { workouts: [], dailies: {}, food: [] });
    const d = D.length ? D[k % D.length] : null, trained = k % 2 === 1;
    if (d && trained && !(L.workouts || []).length) { L.workouts = [{ dayId: d.id, done: true, sets: Object.fromEntries(d.ex.slice(0, 3).map((x, i) =>
        [x.id, [{ kg: EX[x.id] && EX[x.id].bw ? 0 : 40 + 10 * i + Math.round((20 - k) / 3) * 2.5, reps: 8, ok: true }]])) }]; n++; }
    if (!Object.keys(L.dailies || {}).length) { L.dailies = Object.fromEntries((S.daily || []).filter(e => !isRun(e.id)).map((e, i) => [e.id, (k + i) % 4 !== 0])); n++; }
    if (!(L.food || []).length) { L.food = [{ name: "Havregrynsgröt", kcal: 330, protein: 12, meal: 0 }, { name: "Kyckling och ris", kcal: 650, protein: 45, meal: 1 },
        { name: "Kvarg", kcal: 180, protein: 30, meal: 2 }, { name: "Lax och potatis", kcal: 700, protein: 40, meal: 3 }]; n++; }
    if (k % 6 === 0 && !(L.acts || []).length) { L.acts = [{ name: "Padel", min: 60, int: 2 }]; n++; }
  }
  const W = weights();
  for (const k of [21, 14, 7]) if (!W[shift(TODAY, -k)]) { W[shift(TODAY, -k)] = 82 - (21 - k) / 14; n++; }
  if (latestWeight()) S.profile.weight = latestWeight().kg;
  save(); render();
  toast(n ? "Testdata påfylld" : "Allt fanns redan");
}
if (window.DRIV_TEST) {
  // En flytande knapp i stället för ett band: den tar ingen plats, och en tunn ram runt skärmen visar läget hela tiden.
  // Tryck på den för att få fram valen.
  const blank = localStorage.getItem("driv-test-blank") === "1";
  document.body.insertAdjacentHTML("beforeend", `<div class="testbar" role="status" aria-label="Testläge"><div class="testframe" aria-hidden="true"></div>
    <div class="testmenu" hidden><b>Testläge</b><span class="muted small">${blank ? "En tom app." : "En kopia av din data."} Inget här rör din riktiga träning.</span>
      <button data-testseed>Fyll på med testdata</button><button data-testcopy>Ny kopia av min data</button>
      <button data-testreset>Tom app</button><button class="primary" data-testexit>Lämna testläget</button></div>
    <button class="testpill" data-testpill aria-expanded="false">${icon("test", 14)}Test</button></div>`);
  document.addEventListener("click", ev => {
    const m = document.querySelector(".testmenu"), p = ev.target.closest && ev.target.closest("[data-testpill]");
    if (p) { m.hidden = !m.hidden; p.setAttribute("aria-expanded", String(!m.hidden)); return; }
    // Ett val eller ett tryck utanför stänger menyn
    if (!m.hidden && (!(ev.target.closest && ev.target.closest(".testmenu")) || ev.target.closest("button"))) { m.hidden = true; document.querySelector("[data-testpill]").setAttribute("aria-expanded", "false"); }
  }, true);
  document.addEventListener("click", ev => {
    const t = ev.target.closest && ev.target.closest("[data-testseed],[data-testreset],[data-testcopy],[data-testexit]");
    if (!t) return;
    if (t.dataset.testseed !== undefined) seedDemo();
    else if (t.dataset.testreset !== undefined || t.dataset.testcopy !== undefined) {
      // Tom: en ny app från början. Ny kopia: en färsk kopia av den riktiga datan.
      try {
        localStorage.removeItem(KEY);
        if (t.dataset.testcopy !== undefined) localStorage.removeItem("driv-test-blank"); else localStorage.setItem("driv-test-blank", "1");
      } catch (e) { /* blockerad lagring */ }
      location.reload();
    }
    else location.href = location.pathname;
  });
}
