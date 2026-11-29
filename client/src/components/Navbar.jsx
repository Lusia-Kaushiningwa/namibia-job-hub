import { useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";

export function Logo() {
  return (
    <span className="njh-logo">
      Namibia<strong>JOB HUB</strong>
    </span>
  );
}

export default function Navbar() {
  const { user, isAdmin, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();
  const close = () => setOpen(false);

  const handleLogout = () => {
    logout();
    close();
    navigate("/");
  };

  return (
    <nav className="navbar navbar-expand-xl njh-nav sticky-top">
      <div className="container">
        <Link className="navbar-brand" to="/" onClick={close}>
          <Logo />
        </Link>
        <button
          className="navbar-toggler"
          type="button"
          aria-controls="mainNav"
          aria-expanded={open}
          aria-label="Toggle navigation"
          onClick={() => setOpen(!open)}
        >
          <span className="navbar-toggler-icon"></span>
        </button>
        <div className={`collapse navbar-collapse ${open ? "show" : ""}`} id="mainNav">
          <ul className="navbar-nav mx-auto mb-2 mb-xl-0 gap-xl-2">
            <li className="nav-item">
              <NavLink end className="nav-link" to="/" onClick={close}>Explore platforms</NavLink>
            </li>
            <li className="nav-item">
              <NavLink className="nav-link" to="/categories" onClick={close}>Categories</NavLink>
            </li>
            <li className="nav-item">
              <NavLink className="nav-link" to="/about" onClick={close}>About us</NavLink>
            </li>
            <li className="nav-item">
              <NavLink className="nav-link" to="/contact" onClick={close}>Contact</NavLink>
            </li>
            {user && (
              <li className="nav-item">
                <NavLink className="nav-link" to="/dashboard" onClick={close}>My dashboard</NavLink>
              </li>
            )}
            {isAdmin && (
              <li className="nav-item">
                <NavLink className="nav-link" to="/admin" onClick={close}>Admin</NavLink>
              </li>
            )}
          </ul>

          <div className="d-flex align-items-center gap-2 flex-wrap">
            <Link to="/submit" className="btn btn-njh" onClick={close}>
              Submit a platform
            </Link>
            {user ? (
              <>
                <span className="small text-muted d-none d-xl-inline">{user.name}</span>
                <button className="btn btn-outline-secondary btn-sm" onClick={handleLogout}>
                  Log out
                </button>
              </>
            ) : (
              <>
                <Link to="/login" className="btn btn-outline-secondary btn-sm" onClick={close}>
                  Log in
                </Link>
                <Link to="/register" className="btn btn-link njh-link btn-sm" onClick={close}>
                  Register
                </Link>
              </>
            )}
          </div>
        </div>
      </div>
    </nav>
  );
}
