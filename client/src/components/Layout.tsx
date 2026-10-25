import { useEffect, useRef } from "react";
import type { ReactNode } from "react";
import { useLocation } from "react-router";
import { jumpToId } from "../jumpToId";
import { Footer } from "./Footer";
import { Header } from "./Header";

interface LayoutProps {
  sidebar?: ReactNode;
  children: ReactNode;
}

export function Layout({ sidebar, children }: LayoutProps) {
  // The key is "default" only on the first load; after an in-app link it is a real key
  const openedByLink = useRef(useLocation().key !== "default");
  const mainRef = useRef<HTMLElement>(null);

  // a new page starts at the top, like a full page load did; after a link, focus moves to the
  // new content so screen readers announce the page change instead of staying on the old link
  useEffect(() => {
    window.scrollTo(0, 0);
    if (openedByLink.current) {
      mainRef.current?.focus({ preventScroll: true });
    }
  }, []);

  return (
    <div className="page">
      <a className="skip-link" href="#main" onClick={(event) => jumpToId(event, "main")}>
        Skip to main content
      </a>
      <Header />
      <main className="site-main" id="main" tabIndex={-1} ref={mainRef}>
        {children}
      </main>
      {sidebar}
      <Footer />
    </div>
  );
}
