import type { LoadState } from "./types/load-state";
import type { Category, Module, ModuleKind, Plan, Platform } from "./types/module";
import { parseModules } from "./validate";

const MODULES_URL = "data/modules.json";
const KIND_LABELS: Record<ModuleKind, string> = {
  RULE: "Rule",
  SKILL: "Skill",
  AI: "AI",
  PACK: "Pack",
};
const PLAN_LABELS: Record<Plan, string> = { FREE: "Free", VIP: "VIP" };
const PLATFORM_LABELS: Record<Platform, string> = {
  "claude-code": "Claude Code",
  codex: "Codex",
  cursor: "Cursor",
  copilot: "GitHub Copilot",
  antigravity: "Antigravity",
};
const LOAD_ERROR_TEXT = "Could not load the modules. Check your connection and try again.";

// Finds one element and checks its type, so the rest of the code needs no casts
function getElement<T extends Element>(
  selector: string,
  type: new () => T,
  parent: ParentNode = document,
): T {
  const element = parent.querySelector(selector);
  if (!(element instanceof type)) {
    throw new Error("Missing or wrong element: " + selector);
  }
  return element;
}

const grid = getElement(".card-grid", HTMLElement);
const cardTemplate = getElement(".card-template", HTMLTemplateElement);
const statusText = getElement(".status", HTMLElement);
const retryButton = getElement(".status__retry", HTMLButtonElement);
const filterForm = getElement(".filters", HTMLFormElement);
const searchInput = getElement('[name="q"]', HTMLInputElement, filterForm);
const categorySelect = getElement('[name="cat"]', HTMLSelectElement, filterForm);
const kindSelect = getElement('[name="kind"]', HTMLSelectElement, filterForm);
const dialog = getElement(".dialog", HTMLDialogElement);
const selectionBar = getElement(".selection-bar", HTMLElement);
const selectionCount = getElement(".selection-bar__count", HTMLElement);
const selectionCommand = getElement(".selection-bar__command", HTMLElement);
const copyButton = getElement(".selection-bar__copy", HTMLButtonElement);
const copyStatus = getElement(".selection-bar__status", HTMLElement);

let allModules: Module[] = [];
// The button that opened the dialog, so focus can go back to it
let dialogOpener: HTMLElement | null = null;
// Slugs of the ticked cards; a Set keeps them when filters redraw the grid
const selected = new Set<string>();

async function loadModules(): Promise<Module[]> {
  const response = await fetch(MODULES_URL);
  if (!response.ok) {
    throw new Error("Request failed with status " + response.status);
  }
  const data: unknown = await response.json();
  return parseModules(data);
}

// <template> + textContent: data never goes through innerHTML
function createCard(item: Module): HTMLElement {
  const card = cardTemplate.content.firstElementChild?.cloneNode(true);
  if (!(card instanceof HTMLElement)) {
    throw new Error("Card template is empty");
  }
  const openButton = getElement(".card__open", HTMLButtonElement, card);
  openButton.textContent = item.slug;
  openButton.dataset.slug = item.slug;
  getElement(".card__kind", HTMLElement, card).textContent = KIND_LABELS[item.kind];
  getElement(".card__text", HTMLElement, card).textContent = item.summary;
  const plan = getElement(".card__plan", HTMLElement, card);
  plan.textContent = PLAN_LABELS[item.plan];
  plan.classList.toggle("card__plan--vip", item.plan === "VIP");
  const check = getElement(".card__check", HTMLInputElement, card);
  check.value = item.slug;
  check.checked = selected.has(item.slug);
  getElement(".card__select .visually-hidden", HTMLElement, card).textContent = " " + item.slug;
  getElement(".card__action .visually-hidden", HTMLElement, card).textContent = " " + item.slug;
  return card;
}

function installCommand(slugs: string[]): string {
  return "npx dbnit add " + slugs.join(" ");
}

// The category names live in the filter select, so they are written only once
function categoryLabel(value: Category): string {
  const option = Array.from(categorySelect.options).find((o) => o.value === value);
  return option?.textContent ?? value;
}

function openDetails(item: Module, opener: HTMLElement): void {
  getElement(".card__title", HTMLElement, dialog).textContent = item.slug;
  getElement(".card__kind", HTMLElement, dialog).textContent = KIND_LABELS[item.kind];
  getElement(".dialog__text", HTMLElement, dialog).textContent = item.description;
  getElement(".dialog__category", HTMLElement, dialog).textContent = categoryLabel(item.category);
  getElement(".dialog__plan", HTMLElement, dialog).textContent = PLAN_LABELS[item.plan];
  getElement(".dialog__platforms", HTMLElement, dialog).textContent = item.platforms
    .map((platform) => PLATFORM_LABELS[platform])
    .join(", ");
  getElement(".dialog__command", HTMLElement, dialog).textContent = installCommand([item.slug]);
  dialogOpener = opener;
  dialog.showModal();
}

function showSelection(): void {
  selectionBar.hidden = selected.size === 0;
  selectionCount.textContent = selected.size + " selected";
  selectionCommand.textContent = installCommand([...selected]);
  copyStatus.textContent = "";
}

async function copyCommand(): Promise<void> {
  try {
    await navigator.clipboard.writeText(selectionCommand.textContent ?? "");
    copyStatus.textContent = "Copied";
  } catch {
    copyStatus.textContent = "Copy failed";
  }
}

function renderModules(list: Module[]): void {
  grid.replaceChildren(...list.map(createCard));
  if (list.length === 0) {
    statusText.textContent = "Nothing found. Try another search or filter.";
  } else {
    statusText.textContent = "Showing " + list.length + " of " + allModules.length + " modules";
  }
}

function matchesFilters(item: Module, text: string, category: string, kind: string): boolean {
  const haystack = (item.slug + " " + item.summary).toLowerCase();
  return (
    haystack.includes(text) &&
    (category === "" || item.category === category) &&
    (kind === "" || item.kind === kind)
  );
}

// An unknown value in the URL (e.g. ?cat=foo) falls back to "All", the first option
function setSelect(select: HTMLSelectElement, value: string): void {
  select.value = value;
  if (select.selectedIndex === -1) {
    select.selectedIndex = 0;
  }
}

function readFiltersFromUrl(): void {
  const params = new URLSearchParams(location.search);
  searchInput.value = params.get("q") ?? "";
  setSelect(categorySelect, params.get("cat") ?? "");
  setSelect(kindSelect, params.get("kind") ?? "");
}

// replaceState: typing must not fill the back button history. Empty filters are left out.
function saveFiltersToUrl(): void {
  const params = new URLSearchParams();
  for (const [name, value] of new FormData(filterForm)) {
    if (typeof value === "string" && value.trim() !== "") {
      params.set(name, value.trim());
    }
  }
  const query = params.toString();
  history.replaceState(null, "", query ? "?" + query : location.pathname);
}

function applyFilters(): void {
  const text = searchInput.value.trim().toLowerCase();
  renderModules(
    allModules.filter((item) => matchesFilters(item, text, categorySelect.value, kindSelect.value)),
  );
}

// The sidebar counts come from the data, so they never go stale
function showCategoryCounts(): void {
  for (const count of document.querySelectorAll(".sidebar__count")) {
    if (!(count instanceof HTMLElement)) {
      continue;
    }
    count.textContent = String(
      allModules.filter((item) => item.category === count.dataset.category).length,
    );
  }
}

// One place draws every state of the page
function render(state: LoadState): void {
  switch (state.status) {
    case "loading":
      retryButton.hidden = true;
      statusText.textContent = "Loading modules…";
      return;
    case "error":
      statusText.textContent = state.message;
      retryButton.hidden = false;
      return;
    case "ready":
      allModules = state.modules;
      showCategoryCounts();
      // No data yet: typing must not replace the loading/error message
      for (const control of [searchInput, categorySelect, kindSelect]) {
        control.disabled = false;
      }
      readFiltersFromUrl();
      applyFilters();
      return;
    default: {
      // A new status without a case here fails to compile
      const unreachable: never = state;
      return unreachable;
    }
  }
}

async function start(): Promise<void> {
  render({ status: "loading" });
  let modules: Module[];
  // Only the network and the data check may fail here; a bug in render must not look like a network error
  try {
    modules = await loadModules();
  } catch (error) {
    // The user sees a short message; the exact reason (e.g. "Invalid module at index 3") goes to the console
    console.error(error);
    render({ status: "error", message: LOAD_ERROR_TEXT });
    return;
  }
  render({ status: "ready", modules });
}

// One handler for the whole grid: cards come and go, the grid stays
grid.addEventListener("click", (event) => {
  if (!(event.target instanceof Element)) {
    return;
  }
  const openButton = event.target.closest(".card__open");
  if (openButton instanceof HTMLButtonElement) {
    const item = allModules.find((m) => m.slug === openButton.dataset.slug);
    if (item) {
      openDetails(item, openButton);
    }
    return;
  }
  const check = event.target.closest(".card__check");
  if (check instanceof HTMLInputElement) {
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
dialog.addEventListener("close", () => dialogOpener?.focus());

copyButton.addEventListener("click", copyCommand);

// Focus goes to the status line first: the Retry button is about to be hidden
retryButton.addEventListener("click", () => {
  statusText.focus();
  void start();
});
// "input" fires for typing and for select changes, so the list updates live
filterForm.addEventListener("input", () => {
  applyFilters();
  saveFiltersToUrl();
});
// Enter in the search box must not reload the page
filterForm.addEventListener("submit", (event) => event.preventDefault());

void start();
