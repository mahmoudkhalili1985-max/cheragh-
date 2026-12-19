import { useEffect } from "react";
import { Routes, Route, useLocation, Link } from "react-router-dom";
import { AppProvider } from "./context/AppContext";
import Login from "./pages/Login";
import AdminLayout from "./pages/admin/AdminLayout";

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });
  }, [pathname]);
  return null;
}

function NotFound() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center text-center px-5">
      <div className="text-6xl mb-4">✦</div>
      <h1 className="text-3xl font-black gradient-text mb-3">این صفحه پیدا نشد</h1>
      <Link to="/" className="btn-gold">بازگشت به پنل مدیریت</Link>
    </div>
  );
}

function Shell() {
  return (
    <div className="min-h-screen aurora-bg noise">
      <ScrollToTop />
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/" element={<AdminLayout />} />
        <Route path="*" element={<NotFound />} />
      </Routes>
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
