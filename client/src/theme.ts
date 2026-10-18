const THEME_KEY = "theme";
const root = document.documentElement;
const systemDark = matchMedia("(prefers-color-scheme: dark)");

// No data-theme means no saved choice: the system decides
function currentTheme(): "light" | "dark" {
  if (root.dataset.theme === "light" || root.dataset.theme === "dark") {
    return root.dataset.theme;
  }
  return systemDark.matches ? "dark" : "light";
}

function syncToggles(): void {
  for (const toggle of document.querySelectorAll(".theme-toggle")) {
    toggle.setAttribute("aria-pressed", String(currentTheme() === "dark"));
  }
}

// One listener for the whole document, so it works before the button exists
document.addEventListener("click", (event) => {
  if (!(event.target instanceof Element) || !event.target.closest(".theme-toggle")) {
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

syncToggles();
systemDark.addEventListener("change", syncToggles);
