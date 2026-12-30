import { createRoot } from "react-dom/client";
import { BrowserRouter, NavLink, Route, Routes } from "react-router-dom";
import Dictionary from "./pages/Dictionary";
import Flashcards from "./pages/Flashcards";
import Quiz from "./pages/Quiz";
import Progress from "./pages/Progress";
import { useCards } from "./lib/cards";
import { t } from "./lib/strings";
import "./index.css";

function App() {
  const count = useCards().length;
  const link = ({ isActive }: { isActive: boolean }) =>
    `flex-auto whitespace-nowrap rounded-full px-2 py-2 text-center text-xs font-medium sm:text-sm ${isActive ? "bg-emerald-700 text-white" : "text-stone-600"}`;
  return (
    <div className="mx-auto max-w-2xl px-4 py-6">
      <nav className="mb-6 flex gap-1 rounded-full bg-white p-1 shadow-sm">
        <NavLink to="/" end className={link}>{t.dictionary}</NavLink>
        <NavLink to="/flashcards" className={link}>{t.flashcards} ({count})</NavLink>
        <NavLink to="/quiz" className={link}>{t.quiz}</NavLink>
        <NavLink to="/progress" className={link}>{t.progress}</NavLink>
      </nav>
      <Routes>
        <Route path="/" element={<Dictionary />} />
        <Route path="/flashcards" element={<Flashcards />} />
        <Route path="/quiz" element={<Quiz />} />
        <Route path="/progress" element={<Progress />} />
        <Route path="*" element={<Dictionary />} />
      </Routes>
    </div>
  );
}

createRoot(document.getElementById("root")!).render(<BrowserRouter><App /></BrowserRouter>);
