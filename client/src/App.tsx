import { HashRouter, Route, Routes } from "react-router";
import { HomePage } from "./pages/HomePage";
import { PlatformsPage } from "./pages/PlatformsPage";

export function App() {
  return (
    <HashRouter>
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/platforms" element={<PlatformsPage />} />
      </Routes>
    </HashRouter>
  );
}
