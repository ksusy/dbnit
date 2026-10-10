"use strict";

// Loaded in <head> without defer: the saved theme must be set before the first paint, or the page flashes.
const THEME_KEY = "theme";
const root = document.documentElement;
const systemDark = matchMedia("(prefers-color-scheme: dark)");

// localStorage can throw (private mode, blocked cookies); the site still works without it
try {
  const savedTheme = localStorage.getItem(THEME_KEY);
  if (savedTheme === "light" || savedTheme === "dark") {
    root.dataset.theme = savedTheme;
  }
} catch {
  // no storage: use the system theme
}

// No data-theme means no saved choice: the system decides
function currentTheme() {
  if (root.dataset.theme) {
    return root.dataset.theme;
  }
  return systemDark.matches ? "dark" : "light";
}

function syncToggles() {
  for (const toggle of document.querySelectorAll(".theme-toggle")) {
    toggle.setAttribute("aria-pressed", String(currentTheme() === "dark"));
  }
}

// One listener for the whole document, so it works before the button exists
document.addEventListener("click", (event) => {
  if (!event.target.closest(".theme-toggle")) {
    return;
  }
  const nextTheme = currentTheme() === "dark" ? "light" : "dark";
  root.dataset.theme = nextTheme;
  try {
    localStorage.setItem(THEME_KEY, nextTheme);
  } catch {
    // no storage: the choice lasts until reload
  }
  syncToggles();
});

document.addEventListener("DOMContentLoaded", syncToggles);
systemDark.addEventListener("change", syncToggles);
