import { useEffect, useRef, useState } from "react";
import {
  useLocation,
  useNavigate,
  useNavigationType,
  useParams,
  useSearchParams,
} from "react-router";
import { CategorySidebar } from "../components/CategorySidebar";
import { Filters } from "../components/Filters";
import { Layout } from "../components/Layout";
import { ModuleGrid } from "../components/ModuleGrid";
import { ModuleModal } from "../components/ModuleModal";
import { SelectionBar } from "../components/SelectionBar";
import { SuggestForm } from "../components/SuggestForm";
import type { LoadState } from "../types/load-state";
import { CATEGORIES, KINDS } from "../types/module";
import type { Module } from "../types/module";
import { usePageTitle } from "../usePageTitle";
import { parseModules } from "../validate";

// Relative to the page, so it also works under /dbnit/lab-NN/
const MODULES_URL = "data/modules.json";
const LOAD_ERROR_TEXT = "Could not load the modules. Check your connection and try again.";

// location.state of the details route: set when the user opened it from the grid, so Close can go Back
function openedFromGrid(state: unknown): boolean {
  return (
    typeof state === "object" && state !== null && "fromGrid" in state && state.fromGrid === true
  );
}

// Also rendered for /catalog/:slug (nested route without an element): the page stays mounted,
// so the data, filters and selection survive while the dialog is open
export function CatalogPage() {
  const [state, setState] = useState<LoadState<Module[]>>({ status: "loading" });
  // Bumping it re-runs the load effect: that is what Retry does
  const [attempt, setAttempt] = useState(0);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [params, setParams] = useSearchParams();
  const statusRef = useRef<HTMLParagraphElement>(null);
  const navigate = useNavigate();
  const { slug } = useParams();
  // The card button that opened the dialog, so focus can go back to it
  const openerRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    fetch(MODULES_URL, { signal: controller.signal })
      .then(async (response) => {
        if (!response.ok) {
          throw new Error("Request failed with status " + response.status);
        }
        const data: unknown = await response.json();
        return parseModules(data);
      })
      .then((modules) => setState({ status: "ready", data: modules }))
      .catch((error: unknown) => {
        // Leaving the page (or StrictMode's first run) aborts the request on purpose
        if (error instanceof DOMException && error.name === "AbortError") {
          return;
        }
        // The user sees a short message; the exact reason goes to the console
        console.error(error);
        setState({ status: "error", message: LOAD_ERROR_TEXT });
      });
    return () => controller.abort();
  }, [attempt]);

  // The search text is also kept in state: the router updates the URL a tick late and would drop fast keystrokes
  const [query, setQuery] = useState(params.get("q") ?? "");
  // Our own URL writes are REPLACE and keep the typed text; a link or Back/Forward (PUSH/POP) loads the URL's text
  const location = useLocation();
  const navigationType = useNavigationType();
  // (compared by object, not by key: the key is "default" for navigations made outside the router)
  const [seenLocation, setSeenLocation] = useState(location);
  if (location !== seenLocation) {
    setSeenLocation(location);
    if (navigationType !== "REPLACE") {
      setQuery(params.get("q") ?? "");
    }
  }
  // The URL holds the other filters; an unknown value (?cat=foo) means "All"
  const category = CATEGORIES.find((item) => item === params.get("cat")) ?? "";
  const kind = KINDS.find((item) => item === params.get("kind")) ?? "";

  function changeFilter(name: "q" | "cat" | "kind", value: string): void {
    const filters = { q: query, cat: category, kind: kind, [name]: value };
    if (name === "q") {
      setQuery(value);
    }
    // Built from our own values, not from the router's (possibly one tick old) params. Empty ones are left out.
    const next = new URLSearchParams();
    for (const [key, text] of Object.entries(filters)) {
      if (text !== "") {
        next.set(key, text);
      }
    }
    // replace: typing must not fill the back button history
    setParams(next, { replace: true });
  }

  function toggleSelected(slug: string): void {
    // Functional update: the new set is built from the latest one, never from a stale render
    setSelected((previous) => {
      const next = new Set(previous);
      if (next.has(slug)) {
        next.delete(slug);
      } else {
        next.add(slug);
      }
      return next;
    });
  }

  function retry(): void {
    // Focus goes to the status line first: the Retry button is about to disappear
    statusRef.current?.focus();
    setState({ status: "loading" });
    setAttempt(attempt + 1);
  }

  const allModules = state.status === "ready" ? state.data : undefined;
  const openModule = allModules?.find((item) => item.slug === slug);
  usePageTitle(openModule ? openModule.slug + " — dbnit" : "Module catalog — dbnit");

  function openDetails(moduleSlug: string, opener: HTMLElement): void {
    openerRef.current = opener;
    navigate(
      { pathname: "/catalog/" + moduleSlug, search: location.search },
      { state: { fromGrid: true } },
    );
  }

  function closeDetails(): void {
    if (openedFromGrid(location.state)) {
      navigate(-1);
    } else {
      // A direct link has no card that opened it: focus lands on the status line, not on <body>
      openerRef.current = statusRef.current;
      navigate({ pathname: "/catalog", search: location.search }, { replace: true });
    }
  }

  // Unknown slug in a direct link: back to the catalog (a not-found page comes later)
  useEffect(() => {
    if (allModules && slug && !openModule) {
      navigate({ pathname: "/catalog", search: location.search }, { replace: true });
    }
  }, [allModules, slug, openModule, navigate, location.search]);

  // Back, Esc, backdrop and Close all end here
  useEffect(() => {
    if (!slug && openerRef.current?.isConnected) {
      openerRef.current.focus();
    }
  }, [slug]);

  const ready = state.status === "ready";
  const text = query.trim().toLowerCase();
  const visible = (allModules ?? []).filter(
    (item) =>
      (item.slug + " " + item.summary).toLowerCase().includes(text) &&
      (category === "" || item.category === category) &&
      (kind === "" || item.kind === kind),
  );

  let statusText = "Loading modules…";
  if (state.status === "error") {
    statusText = state.message;
  } else if (allModules) {
    statusText =
      visible.length === 0
        ? "Nothing found. Try another search or filter."
        : "Showing " + visible.length + " of " + allModules.length + " modules";
  }

  return (
    <Layout sidebar={<CategorySidebar modules={allModules} />}>
      <h1>Module catalog</h1>
      <p>
        Modules are rules, skills, AI checks and packs that you install into your AI coding tool.
      </p>
      <section className="page-section">
        <h2>Modules</h2>
        <Filters
          query={query}
          category={category}
          kind={kind}
          disabled={!ready}
          onChange={changeFilter}
        />
        <p className="status" role="status" tabIndex={-1} ref={statusRef}>
          {statusText}
        </p>
        {state.status === "error" && (
          <button className="button status__retry" type="button" onClick={retry}>
            Retry
          </button>
        )}
        <ModuleGrid
          modules={visible}
          selected={selected}
          onToggle={toggleSelected}
          onOpen={openDetails}
        />
        <SelectionBar slugs={[...selected]} />
      </section>
      <section className="page-section">
        <h2>Suggest a module</h2>
        <p>
          Know a check that is missing? Send it to us. All fields are required unless marked
          optional.
        </p>
        <SuggestForm />
      </section>
      {openModule && <ModuleModal module={openModule} onClose={closeDetails} />}
    </Layout>
  );
}
