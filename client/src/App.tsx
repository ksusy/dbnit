import { lazy, Suspense } from "react";
import { HashRouter, Route, Routes } from "react-router";
import { AuthProvider } from "./auth";
import { HomePage } from "./pages/HomePage";
import { NotFoundPage } from "./pages/NotFoundPage";

// Home and NotFound stay eager: the landing page and a tiny page CatalogPage also uses
const CatalogPage = lazy(() =>
  import("./pages/CatalogPage").then((m) => ({ default: m.CatalogPage })),
);
const LoginPage = lazy(() => import("./pages/LoginPage").then((m) => ({ default: m.LoginPage })));
const PlatformsPage = lazy(() =>
  import("./pages/PlatformsPage").then((m) => ({ default: m.PlatformsPage })),
);

export function App() {
  return (
    <AuthProvider>
      <HashRouter>
        <Suspense
          fallback={
            <p className="status" role="status">
              Loading…
            </p>
          }
        >
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/catalog" element={<CatalogPage />}>
              <Route path=":slug" element={null} />
            </Route>
            <Route path="/login" element={<LoginPage />} />
            <Route path="/platforms" element={<PlatformsPage />} />
            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </Suspense>
      </HashRouter>
    </AuthProvider>
  );
}
