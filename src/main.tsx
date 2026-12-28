import { createRoot } from "react-dom/client";
import { BrowserRouter, NavLink, Route, Routes } from "react-router-dom";
import Dictionary from "./pages/Dictionary";
import Flashcards from "./pages/Flashcards";
import Quiz from "./pages/Quiz";
import { useCards } from "./lib/cards";
import { t } from "./lib/strings";
import "./index.css";

function App() {
  const count = useCards().length;
  const link = ({ isActive }: { isActive: boolean }) =>
    `flex-1 rounded-full py-2 text-center text-sm font-medium ${isActive ? "bg-emerald-700 text-white" : "text-stone-600"}`;
  return (
    <div className="mx-auto max-w-2xl px-4 py-6">
      <nav className="mb-6 flex gap-1 rounded-full bg-white p-1 shadow-sm">
        <NavLink to="/" end className={link}>{t.dictionary}</NavLink>
        <NavLink to="/flashcards" className={link}>{t.flashcards} ({count})</NavLink>
        <NavLink to="/quiz" className={link}>{t.quiz}</NavLink>
      </nav>
      <Routes>
        <Route path="/" element={<Dictionary />} />
        <Route path="/flashcards" element={<Flashcards />} />
        <Route path="/quiz" element={<Quiz />} />
        <Route path="*" element={<Dictionary />} />
      </Routes>
    </div>
  );
}

createRoot(document.getElementById("root")!).render(<BrowserRouter><App /></BrowserRouter>);
