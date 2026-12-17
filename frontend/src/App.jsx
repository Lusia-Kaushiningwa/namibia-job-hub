import { Routes, Route, Navigate, Outlet } from "react-router-dom";
import { useAuth } from "./context/AuthContext.jsx";
import Footer from "./components/Footer.jsx";
import Landing from "./pages/Landing.jsx";
import Navbar from "./components/Navbar.jsx";
import ProtectedRoute from "./components/ProtectedRoute.jsx";
import Home from "./pages/Home.jsx";
import PlatformPage from "./pages/PlatformPage.jsx";
import Auth from "./pages/Auth.jsx";
import MyPlatforms from "./pages/MyPlatforms.jsx";
import InterviewPrep from "./pages/InterviewPrep.jsx";
import AdminLayout from "./pages/AdminLayout.jsx";
import AdminDashboard from "./pages/AdminDashboard.jsx";

// Public site. Admins never see it: they are sent to their own console.
function PublicLayout() {
  const { user } = useAuth();
  if (user?.role === "admin") return <Navigate to="/admin" replace />;
  return (
    <>
      <Navbar />
      <main><Outlet /></main>
      <Footer />
    </>
  );
}

export default function App() {
  return (
    <Routes>
      <Route element={<PublicLayout />}>
        <Route path="/" element={<Landing />} />
        <Route path="/jobs" element={<Home key="jobs" hub="jobs" />} />
        <Route path="/tenders" element={<Home key="tenders" hub="tenders" />} />
        <Route element={<div className="wrap"><Outlet /></div>}>
        <Route path="/platforms/:id" element={<PlatformPage />} />
        <Route path="/auth" element={<Auth />} />
        <Route path="/interview-prep" element={<ProtectedRoute><InterviewPrep /></ProtectedRoute>} />
        <Route path="/my-platforms" element={<ProtectedRoute roles={["platform_owner"]}><MyPlatforms /></ProtectedRoute>} />
        </Route>
      </Route>
      <Route path="/admin" element={<ProtectedRoute roles={["admin"]}><AdminLayout /></ProtectedRoute>}>
        <Route index element={<AdminDashboard />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
