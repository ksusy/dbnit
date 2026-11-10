import { HashRouter, Route, Routes } from "react-router";
import { AuthProvider } from "./auth";
import { HomePage } from "./pages/HomePage";
import { CatalogPage } from "./pages/CatalogPage";
import { LoginPage } from "./pages/LoginPage";
import { NotFoundPage } from "./pages/NotFoundPage";
import { PlatformsPage } from "./pages/PlatformsPage";

export function App() {
  return (
    <AuthProvider>
      <HashRouter>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/catalog" element={<CatalogPage />}>
            <Route path=":slug" element={null} />
          </Route>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/platforms" element={<PlatformsPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </HashRouter>
    </AuthProvider>
  );
}
