import type { MouseEvent } from "react";

// Under HashRouter a "#id" link would be read as a route, so scroll and focus by hand
export function jumpToId(event: MouseEvent<HTMLAnchorElement>, id: string): void {
  const target = document.getElementById(id);
  if (!target) {
    return;
  }
  event.preventDefault();
  target.scrollIntoView();
  target.focus();
}
