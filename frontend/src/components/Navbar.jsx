import { Link, NavLink, useNavigate } from "react-router-dom";
import Brand from "./Brand.jsx";
import { useAuth } from "../context/AuthContext.jsx";

const ROLE_LABEL = { job_seeker: "Job seeker", platform_owner: "Platform owner" };

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  return (
    <header className="topbar">
      <div className="wrap bar">
        <Brand />
        <nav className="bar-nav">
          <NavLink to="/" end>Home</NavLink>
          <NavLink to="/jobs">Job platforms</NavLink>
          <NavLink to="/tenders">Tender platforms</NavLink>
          <NavLink to="/interview-prep">Interview prep</NavLink>
          {user?.role === "platform_owner" && <NavLink to="/my-platforms">My platforms</NavLink>}
          {user ? (
            <>
              <span className="pill">{ROLE_LABEL[user.role]} · {user.name}</span>
              <button className="btn" onClick={() => { logout(); navigate("/"); }}>Log out</button>
            </>
          ) : (
            <>
              <Link className="btn" to="/auth?mode=login">Log in</Link>
              <Link className="btn primary" to="/auth?mode=register">Register</Link>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
