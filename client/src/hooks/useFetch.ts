import { useEffect, useState } from "react";
import type { LoadState } from "../types/load-state";

// parse must be a stable function (declared at module level), or the effect would run on every render
export function useFetch<T>(
  url: string,
  parse: (data: unknown) => T,
  errorMessage: string,
): { state: LoadState<T>; retry: () => void; refresh: () => void } {
  const [state, setState] = useState<LoadState<T>>({ status: "loading" });
  // Bumping it re-runs the effect: that is what retry and refresh do
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    fetch(url, { signal: controller.signal })
      .then(async (response) => {
        if (!response.ok) {
          throw new Error("Request failed with status " + response.status);
        }
        const data: unknown = await response.json();
        return parse(data);
      })
      .then((data) => setState({ status: "ready", data }))
      .catch((error: unknown) => {
        // Leaving the page (or StrictMode's first run) aborts the request on purpose
        if (error instanceof DOMException && error.name === "AbortError") {
          return;
        }
        // The user sees a short message; the exact reason goes to the console
        console.error(error);
        setState({ status: "error", message: errorMessage });
      });
    return () => controller.abort();
  }, [url, parse, errorMessage, attempt]);

  function retry(): void {
    setState({ status: "loading" });
    setAttempt((previous) => previous + 1);
  }

  // Loads again but keeps showing the old data, so cards and focus stay where they are
  function refresh(): void {
    setAttempt((previous) => previous + 1);
  }

  return { state, retry, refresh };
}
