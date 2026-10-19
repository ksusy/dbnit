import { useEffect } from "react";
import type { ReactNode } from "react";
import { jumpToId } from "../jumpToId";
import { Footer } from "./Footer";
import { Header } from "./Header";
import { SectionNav } from "./SectionNav";
import type { SectionLink } from "./SectionNav";

interface LayoutProps {
  sections: SectionLink[];
  children: ReactNode;
}

export function Layout({ sections, children }: LayoutProps) {
  // a new page starts at the top, like a full page load did
  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  return (
    <div className="page">
      <a className="skip-link" href="#main" onClick={(event) => jumpToId(event, "main")}>
        Skip to main content
      </a>
      <Header />
      <main className="site-main" id="main" tabIndex={-1}>
        {children}
      </main>
      <SectionNav links={sections} />
      <Footer />
    </div>
  );
}
