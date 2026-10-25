import { useEffect } from "react";

// One app, many pages: each page sets the tab title itself; index.html keeps a default for the first load
export function usePageTitle(title: string): void {
  useEffect(() => {
    document.title = title;
  }, [title]);
}
