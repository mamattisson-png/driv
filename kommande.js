"use strict";

// Två källor i samma version av DRIV: docs/nyheter.md (vad som är nytt, för användarna) och docs/kommande.md
// (allt som planeras och byggs). Hämtas från den egna domänen och kan därför även lagras av service workern.
// Användarna ser Nyheter och det som är På gång och märkt för alla; utvecklaren ser dessutom Allt och Nästa version.
let upcomingItems = null;
let upcomingNews = null;
let upcomingError = false;
let upcomingLoading = false;
let upcomingTab = "news";
let upcomingAll = "active";

const upcomingAdmin = () => (typeof isDevAccount === "function" && isDevAccount()) || (typeof stats !== "undefined" && stats.admin);

function parseUpcomingMarkdown(markdown) {
  const rows = [];
  const details = {};
  for (const line of markdown.split(/\r?\n/)) {
    const detail = line.match(/^(\d+)\. \*\*[^*]+\*\*:\s*(.*)$/);
    if (detail) details[+detail[1]] = detail[2];
  }
  for (const line of markdown.split(/\r?\n/)) {
    if (!/^\|\s*\d+\s*\|/.test(line)) continue;
    const cols = line.split("|").slice(1, -1).map(x => x.trim());
    if (cols.length < 5) continue;
    const id = Number(cols[0]);
    if (!Number.isInteger(id)) continue;
    rows.push({ id, title: cols[1], category: cols[2], priority: cols[3],
      status: cols[4], visible: (cols[5] || "Alla") !== "Intern", description: details[id] || "" });
  }
  return rows;
}
// Nyheter: "## Version X · datum" följt av punkter. "## Nästa version" är det som ännu inte är släppt.
function parseNewsMarkdown(markdown) {
  const out = [];
  let cur = null;
  for (const line of markdown.split(/\r?\n/)) {
    const h = line.match(/^## (.+)$/);
    if (h) { cur = { title: h[1].trim(), next: /^nästa version$/i.test(h[1].trim()), items: [] }; out.push(cur); continue; }
    const li = line.match(/^- (.+)$/);
    if (li && cur) cur.items.push(li[1].trim());
  }
  return out.filter(v => v.items.length || v.next);
}

function upcomingFeaturesView() {
  if (!upcomingItems) return '<p class="muted small">Laddar …</p>';
  const admin = upcomingAdmin();
  const planned = upcomingItems.filter(x => x.status !== "Klar" && x.visible);
  const news = (upcomingNews || []).filter(v => admin ? v.next ? v.items.length : true : !v.next);
  const tabs = [["news", "Nyheter"], ["planned", `På gång${planned.length ? ` (${planned.length})` : ""}`], ...(admin ? [["all", "Allt"]] : [])];
  const tabBar = `<div class="up-tabs" role="tablist" aria-label="Visa">${tabs.map(([k, n]) =>
    `<button type="button" role="tab" class="${upcomingTab === k ? "on" : ""}" aria-selected="${upcomingTab === k}" data-upcoming-tab="${k}">${n}</button>`).join("")}</div>`;
  const item = x => `<li><span class="upcoming-status">${esc(x.status)}${x.visible ? "" : " · intern"} · ${esc(x.priority)} prioritet</span>
    <h2>${x.id}. ${esc(x.title)}</h2>${x.description || x.category ? `<p class="muted small">${esc(x.description || x.category)}</p>` : ""}</li>`;
  let body = "";
  if (upcomingTab === "news") {
    body = news.length ? news.map((v, k) => `<section class="nyh ${v.next ? "next" : ""}"><h2>${esc(v.next ? "Nästa version · inte släppt än" : v.title)}</h2>
        <ul>${v.items.map(t => `<li>${esc(t)}</li>`).join("")}</ul></section>`).join("") : '<p class="muted small">Inga nyheter än.</p>';
  } else if (upcomingTab === "planned") {
    body = planned.length ? `<ul class="upcoming-list">${planned.map(item).join("")}</ul>`
      : `<p class="muted small">Inget planerat just nu. Har du ett förslag? Skriv under Tyck till.</p>`;
  } else {
    const act = upcomingItems.filter(x => x.status !== "Klar"), done = upcomingItems.filter(x => x.status === "Klar");
    const shown = upcomingAll === "done" ? done.slice().reverse() : act;
    body = `<div class="seg two up-allseg"><button class="${upcomingAll === "active" ? "on" : ""}" data-upcoming-all="active">Öppna (${act.length})</button><button class="${upcomingAll === "done" ? "on" : ""}" data-upcoming-all="done">Klara (${done.length})</button></div>
      ${shown.length ? `<ul class="upcoming-list" aria-label="Alla förbättringar">${shown.map(item).join("")}</ul>` : '<p class="muted small">Inga öppna punkter.</p>'}`;
  }
  return `<p class="muted small upcoming-intro">${upcomingTab === "all" ? "Hela listan, bara för dig. Märkt intern syns inte för användarna." : "Vad som är nytt i DRIV och vad som är på gång."}</p>${tabBar}${body}`;
}

document.addEventListener("click", event => {
  const button = event.target.closest && event.target.closest("[data-upcoming-tab],[data-upcoming-all]");
  if (!button) return;
  if (button.dataset.upcomingAll) upcomingAll = button.dataset.upcomingAll;
  else upcomingTab = button.dataset.upcomingTab;
  const target = document.getElementById("upcoming-content");
  if (target) target.innerHTML = upcomingFeaturesView();
});

async function loadUpcomingFeatures() {
  if (upcomingItems || upcomingLoading) return;
  upcomingLoading = true;
  try {
    const [response, newsResponse] = await Promise.all([fetch("docs/kommande.md"), fetch("docs/nyheter.md").catch(() => null)]);
    if (!response.ok) throw new Error("Kunde inte läsa listan");
    const parsed = parseUpcomingMarkdown(await response.text());
    if (!parsed.length) throw new Error("Listan är tom");
    upcomingNews = newsResponse && newsResponse.ok ? parseNewsMarkdown(await newsResponse.text()) : [];
    upcomingItems = parsed;
    upcomingError = false;
  } catch (err) {
    upcomingError = true;
  } finally {
    upcomingLoading = false;
    const target = document.getElementById("upcoming-content");
    if (target) target.innerHTML = upcomingError
      ? '<p class="muted small">Kunde inte ladda förbättringslistan. Kontrollera anslutningen och öppna sidan igen.</p>'
      : upcomingFeaturesView();
  }
}

function upcomingFeaturesPage() {
  // Hämtningen påverkar inte pass, timer eller annan appdata.
  if (!upcomingItems && !upcomingLoading) void loadUpcomingFeatures();
  return `<section class="upcoming-page"><button class="backbtn" data-tab="profil">${icon("left", 18)}Inställningar</button>
    <h1 class="ptitle">Nyheter</h1><div id="upcoming-content">${upcomingFeaturesView()}</div></section>`;
}
