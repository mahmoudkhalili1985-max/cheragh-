import { useEffect } from "react";
import { Routes, Route, useLocation, Link } from "react-router-dom";
import { AppProvider } from "./context/AppContext";
import Nav from "./components/Nav";
import Footer from "./components/Footer";
import Home from "./pages/Home";
import About from "./pages/About";
import Events from "./pages/Events";
import EventDetail from "./pages/EventDetail";
import Articles from "./pages/Articles";
import ArticleDetail from "./pages/ArticleDetail";
import Login from "./pages/Login";
import Account from "./pages/Account";
import Pay from "./pages/Pay";
import Videos from "./pages/Videos";
import Ticket from "./pages/Ticket";
import AdminLayout from "./pages/admin/AdminLayout";

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    if (pathname !== "/") window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });
  }, [pathname]);
  return null;
}

function NotFound() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center text-center px-5 pt-24">
      <div className="text-6xl mb-4">✦</div>
      <h1 className="text-3xl font-black gradient-text mb-3">این صفحه در کیهان پیدا نشد</h1>
      <p className="text-white/55 text-sm mb-6">به مسیر خود بازگردید و سفر را ادامه دهید.</p>
      <Link to="/" className="btn-gold">بازگشت به خانه</Link>
    </div>
  );
}

function Shell() {
  const { pathname } = useLocation();
  const isHome = pathname === "/";
  return (
    <div className={`min-h-screen ${isHome ? "" : "aurora-bg"} noise`}>
      <ScrollToTop />
      <Nav />
      <div className="relative">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/about" element={<About />} />
          <Route path="/events" element={<Events />} />
          <Route path="/events/:slug" element={<EventDetail />} />
          <Route path="/articles" element={<Articles />} />
          <Route path="/articles/:slug" element={<ArticleDetail />} />
          <Route path="/login" element={<Login />} />
          <Route path="/account" element={<Account />} />
          <Route path="/pay/:authority" element={<Pay />} />
          <Route path="/videos" element={<Videos />} />
          <Route path="/ticket/:token" element={<Ticket />} />
          <Route path="/admin" element={<AdminLayout />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </div>
      <Footer />
    </div>
  );
}

export default function App() {
  return (
    <AppProvider>
      <Shell />
    </AppProvider>
  );
}
