import { HashRouter, Route, Routes } from "react-router";
import { HomePage } from "./pages/HomePage";
import { CatalogPage } from "./pages/CatalogPage";
import { PlatformsPage } from "./pages/PlatformsPage";

export function App() {
  return (
    <HashRouter>
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/catalog" element={<CatalogPage />}>
          <Route path=":slug" element={null} />
        </Route>
        <Route path="/platforms" element={<PlatformsPage />} />
      </Routes>
    </HashRouter>
  );
}
