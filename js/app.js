"use strict";

const MODULES_URL = "data/modules.json";
const KIND_LABELS = { RULE: "Rule", SKILL: "Skill", AI: "AI", PACK: "Pack" };
const PLAN_LABELS = { FREE: "Free", VIP: "VIP" };

const grid = document.querySelector(".card-grid");
const cardTemplate = document.querySelector(".card-template");
const statusText = document.querySelector(".status");
const retryButton = document.querySelector(".status__retry");

let allModules = [];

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
  card.querySelector(".card__title").textContent = item.slug;
  card.querySelector(".card__kind").textContent = KIND_LABELS[item.kind];
  card.querySelector(".card__text").textContent = item.summary;
  const plan = card.querySelector(".card__plan");
  plan.textContent = PLAN_LABELS[item.plan];
  plan.classList.toggle("card__plan--vip", item.plan === "VIP");
  card.querySelector(".card__action .visually-hidden").textContent = " " + item.slug;
  return card;
}

function renderModules(list) {
  grid.replaceChildren(...list.map(createCard));
  if (list.length === 0) {
    statusText.textContent = "No modules found.";
  } else {
    statusText.textContent = "Showing " + list.length + " of " + allModules.length + " modules";
  }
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
  renderModules(allModules);
}

// Focus goes to the status line first: the Retry button is about to be hidden
retryButton.addEventListener("click", () => {
  statusText.focus();
  start();
});

start();
