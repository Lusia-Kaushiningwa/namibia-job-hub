import { Outlet, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";

// A separate shell from the public site: different header, no public navigation.
export default function AdminLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  return (
    <div className="admin">
      <header className="admin-bar">
        <b>Admin console · Namibia Industry Opportunity Connect</b>
        <span>
          {user.name}{" "}
          <button className="btn" onClick={() => { logout(); navigate("/auth"); }}>Log out</button>
        </span>
      </header>
      <main className="wrap"><Outlet /></main>
    </div>
  );
}
