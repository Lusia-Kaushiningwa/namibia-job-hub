import { NavLink, Outlet } from "react-router-dom";

const LINKS = [
  { to: "/admin", label: "Overview", end: true },
  { to: "/admin/websites", label: "Websites" },
  { to: "/admin/submissions", label: "Submissions" },
  { to: "/admin/categories", label: "Categories" },
  { to: "/admin/vacancies", label: "Vacancies" },
  { to: "/admin/verify", label: "Verify links" },
  { to: "/admin/users", label: "Users" },
  { to: "/admin/messages", label: "Messages" },
];

export default function AdminLayout() {
  return (
    <section className="py-5">
      <div className="container">
        <p className="njh-eyebrow text-njh">ADMINISTRATOR</p>
        <h1 className="njh-h2 mb-4">Admin dashboard</h1>
        <ul className="nav njh-admin-tabs mb-4">
          {LINKS.map((l) => (
            <li className="nav-item" key={l.to}>
              <NavLink end={l.end} to={l.to} className="nav-link">
                {l.label}
              </NavLink>
            </li>
          ))}
        </ul>
        <Outlet />
      </div>
    </section>
  );
}
