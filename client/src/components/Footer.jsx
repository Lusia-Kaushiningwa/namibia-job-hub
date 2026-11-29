import { Link } from "react-router-dom";
import { Logo } from "./Navbar.jsx";

export default function Footer() {
  return (
    <footer className="njh-footer">
      <div className="container py-5">
        <div className="row gy-3 align-items-center">
          <div className="col-md-6">
            <Link to="/" className="text-decoration-none">
              <Logo />
            </Link>
            <p className="mb-0 mt-2 small opacity-75">
              Every recruitment platform. One destination. Made for Namibia
            </p>
            <p className="mb-0 mt-2 small">
              <Link to="/about" className="text-white opacity-75 me-3">About</Link>
              <Link to="/contact" className="text-white opacity-75">Contact</Link>
            </p>
          </div>
          <div className="col-md-6 text-md-end small opacity-75">
            <div>© 2026 Namibia Job Hub</div>
            <div>Your next opportunity starts with the right connection.</div>
          </div>
        </div>
      </div>
    </footer>
  );
}
