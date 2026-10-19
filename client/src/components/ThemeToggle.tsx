import { useEffect, useState } from "react";

const THEME_KEY = "theme";
type Theme = "light" | "dark";

// No data-theme means no saved choice: the system decides
function readTheme(systemDark: MediaQueryList): Theme {
  const saved = document.documentElement.dataset.theme;
  if (saved === "light" || saved === "dark") {
    return saved;
  }
  return systemDark.matches ? "dark" : "light";
}

export function ThemeToggle() {
  const [theme, setTheme] = useState<Theme>(() =>
    readTheme(matchMedia("(prefers-color-scheme: dark)")),
  );

  useEffect(() => {
    const systemDark = matchMedia("(prefers-color-scheme: dark)");
    const onChange = () => setTheme(readTheme(systemDark));
    systemDark.addEventListener("change", onChange);
    return () => systemDark.removeEventListener("change", onChange);
  }, []);

  function toggle(): void {
    const next: Theme = theme === "dark" ? "light" : "dark";
    document.documentElement.dataset.theme = next;
    try {
      localStorage.setItem(THEME_KEY, next);
    } catch {
      // no storage: the choice lasts until reload
    }
    setTheme(next);
  }

  return (
    <button className="theme-toggle" type="button" aria-pressed={theme === "dark"} onClick={toggle}>
      <svg
        className="theme-toggle__icon theme-toggle__sun"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        aria-hidden="true"
        focusable="false"
      >
        <circle cx="12" cy="12" r="4" />
        <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
      </svg>
      <svg
        className="theme-toggle__icon theme-toggle__moon"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinejoin="round"
        aria-hidden="true"
        focusable="false"
      >
        <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" />
      </svg>
      <span className="visually-hidden">Dark theme</span>
    </button>
  );
}
