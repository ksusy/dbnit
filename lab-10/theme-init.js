// Classic script in <head>: runs before first paint so a saved theme does not flash
try {
  const saved = localStorage.getItem("theme");
  if (saved === "light" || saved === "dark") {
    document.documentElement.dataset.theme = saved;
  }
} catch {
  // no storage: the system theme decides
}
