"use strict";

const MODULES_URL = "data/modules.json";
const KIND_LABELS = { RULE: "Rule", SKILL: "Skill", AI: "AI", PACK: "Pack" };
const PLAN_LABELS = { FREE: "Free", VIP: "VIP" };
const PLATFORM_LABELS = {
  "claude-code": "Claude Code",
  codex: "Codex",
  cursor: "Cursor",
  copilot: "GitHub Copilot",
  antigravity: "Antigravity",
};

const grid = document.querySelector(".card-grid");
const cardTemplate = document.querySelector(".card-template");
const statusText = document.querySelector(".status");
const retryButton = document.querySelector(".status__retry");
const filterForm = document.querySelector(".filters");
const dialog = document.querySelector(".dialog");
const selectionBar = document.querySelector(".selection-bar");
const selectionCount = document.querySelector(".selection-bar__count");
const selectionCommand = document.querySelector(".selection-bar__command");
const copyButton = document.querySelector(".selection-bar__copy");
const copyStatus = document.querySelector(".selection-bar__status");

let allModules = [];
// The button that opened the dialog, so focus can go back to it
let dialogOpener = null;
// Slugs of the ticked cards; a Set keeps them when filters redraw the grid
const selected = new Set();

// shortcut: the JSON is trusted and not validated, a schema check comes with TypeScript in lab 6
async function loadModules() {
  const response = await fetch(MODULES_URL);
  if (!response.ok) {
    throw new Error("Request failed with status " + response.status);
  }
  return response.json();
}

// <template> + textContent: data never goes through innerHTML
function createCard(item) {
  const card = cardTemplate.content.firstElementChild.cloneNode(true);
  const openButton = card.querySelector(".card__open");
  openButton.textContent = item.slug;
  openButton.dataset.slug = item.slug;
  card.querySelector(".card__kind").textContent = KIND_LABELS[item.kind];
  card.querySelector(".card__text").textContent = item.summary;
  const plan = card.querySelector(".card__plan");
  plan.textContent = PLAN_LABELS[item.plan];
  plan.classList.toggle("card__plan--vip", item.plan === "VIP");
  const check = card.querySelector(".card__check");
  check.value = item.slug;
  check.checked = selected.has(item.slug);
  card.querySelector(".card__select .visually-hidden").textContent = " " + item.slug;
  card.querySelector(".card__action .visually-hidden").textContent = " " + item.slug;
  return card;
}

function installCommand(slugs) {
  return "npx dbnit add " + slugs.join(" ");
}

// The category names live in the filter select, so they are written only once
function categoryLabel(value) {
  const option = Array.from(filterForm.elements.cat.options).find((o) => o.value === value);
  return option.textContent;
}

function openDetails(item, opener) {
  dialog.querySelector(".card__title").textContent = item.slug;
  dialog.querySelector(".card__kind").textContent = KIND_LABELS[item.kind];
  dialog.querySelector(".dialog__text").textContent = item.description;
  dialog.querySelector(".dialog__category").textContent = categoryLabel(item.category);
  dialog.querySelector(".dialog__plan").textContent = PLAN_LABELS[item.plan];
  dialog.querySelector(".dialog__platforms").textContent = item.platforms
    .map((platform) => PLATFORM_LABELS[platform])
    .join(", ");
  dialog.querySelector(".dialog__command").textContent = installCommand([item.slug]);
  dialogOpener = opener;
  dialog.showModal();
}

function showSelection() {
  selectionBar.hidden = selected.size === 0;
  selectionCount.textContent = selected.size + " selected";
  selectionCommand.textContent = installCommand([...selected]);
  copyStatus.textContent = "";
}

async function copyCommand() {
  try {
    await navigator.clipboard.writeText(selectionCommand.textContent);
    copyStatus.textContent = "Copied";
  } catch {
    copyStatus.textContent = "Copy failed";
  }
}

function renderModules(list) {
  grid.replaceChildren(...list.map(createCard));
  if (list.length === 0) {
    statusText.textContent = "Nothing found. Try another search or filter.";
  } else {
    statusText.textContent = "Showing " + list.length + " of " + allModules.length + " modules";
  }
}

function matchesFilters(item, text, category, kind) {
  const haystack = (item.slug + " " + item.summary).toLowerCase();
  return (
    haystack.includes(text) &&
    (category === "" || item.category === category) &&
    (kind === "" || item.kind === kind)
  );
}

// An unknown value in the URL (e.g. ?cat=foo) falls back to "All", the first option
function setSelect(select, value) {
  select.value = value;
  if (select.selectedIndex === -1) {
    select.selectedIndex = 0;
  }
}

function readFiltersFromUrl() {
  const params = new URLSearchParams(location.search);
  filterForm.elements.q.value = params.get("q") ?? "";
  setSelect(filterForm.elements.cat, params.get("cat") ?? "");
  setSelect(filterForm.elements.kind, params.get("kind") ?? "");
}

// replaceState: typing must not fill the back button history. Empty filters are left out.
function saveFiltersToUrl() {
  const params = new URLSearchParams();
  for (const [name, value] of new FormData(filterForm)) {
    if (value.trim() !== "") {
      params.set(name, value.trim());
    }
  }
  const query = params.toString();
  history.replaceState(null, "", query ? "?" + query : location.pathname);
}

function applyFilters() {
  const text = filterForm.elements.q.value.trim().toLowerCase();
  const category = filterForm.elements.cat.value;
  const kind = filterForm.elements.kind.value;
  renderModules(allModules.filter((item) => matchesFilters(item, text, category, kind)));
}

function showError() {
  statusText.textContent = "Could not load the modules. Check your connection and try again.";
  retryButton.hidden = false;
}

// The sidebar counts come from the data, so they never go stale
function showCategoryCounts() {
  for (const count of document.querySelectorAll(".sidebar__count")) {
    count.textContent = allModules.filter((item) => item.category === count.dataset.category).length;
  }
}

async function start() {
  retryButton.hidden = true;
  statusText.textContent = "Loading modules…";
  try {
    allModules = await loadModules();
  } catch {
    showError();
    return;
  }
  showCategoryCounts();
  // No data yet: typing must not replace the loading/error message
  for (const control of filterForm.elements) {
    control.disabled = false;
  }
  readFiltersFromUrl();
  applyFilters();
}

// One handler for the whole grid: cards come and go, the grid stays
grid.addEventListener("click", (event) => {
  const openButton = event.target.closest(".card__open");
  if (openButton) {
    const item = allModules.find((m) => m.slug === openButton.dataset.slug);
    openDetails(item, openButton);
    return;
  }
  const check = event.target.closest(".card__check");
  if (check) {
    if (check.checked) {
      selected.add(check.value);
    } else {
      selected.delete(check.value);
    }
    showSelection();
  }
});

// Esc and the Close button are native; a click on the backdrop hits the dialog itself
dialog.addEventListener("click", (event) => {
  if (event.target === dialog) {
    dialog.close();
  }
});
dialog.addEventListener("close", () => dialogOpener.focus());

copyButton.addEventListener("click", copyCommand);

// Focus goes to the status line first: the Retry button is about to be hidden
retryButton.addEventListener("click", () => {
  statusText.focus();
  start();
});
// "input" fires for typing and for select changes, so the list updates live
filterForm.addEventListener("input", () => {
  applyFilters();
  saveFiltersToUrl();
});
// Enter in the search box must not reload the page
filterForm.addEventListener("submit", (event) => event.preventDefault());

start();
