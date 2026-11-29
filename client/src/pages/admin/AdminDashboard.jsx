import { Link } from "react-router-dom";
import ErrorAlert from "../../components/ErrorAlert.jsx";
import { useApi } from "../../hooks/useApi.js";

export default function AdminDashboard() {
  const { data, error } = useApi("/admin/stats");
  const s = data?.stats;

  const tiles = s && [
    { label: "Pending submissions", value: s.pending_submissions, to: "/admin/submissions", alert: s.pending_submissions > 0 },
    { label: "Listed websites", value: `${s.active_websites} / ${s.websites}`, to: "/admin/websites" },
    { label: "Broken links", value: s.broken_links, to: "/admin/verify", alert: s.broken_links > 0 },
    { label: "Active vacancies", value: s.vacancies, to: "/admin/vacancies" },
    { label: "Registered users", value: s.users, to: "/admin/users" },
    { label: "Unread messages", value: s.unread_messages, to: "/admin/messages", alert: s.unread_messages > 0 },
    { label: "Categories", value: s.categories, to: "/admin/categories" },
  ];

  return (
    <>
      <ErrorAlert error={error} />
      <div className="row g-3">
        {tiles?.map((t) => (
          <div className="col-6 col-md-4 col-lg-3" key={t.label}>
            <Link to={t.to} className="text-decoration-none">
              <div className="njh-card card h-100">
                <div className="card-body">
                  <div className={`njh-stat ${t.alert ? "text-njh" : ""}`}>{t.value}</div>
                  <div className="text-muted small">{t.label}</div>
                </div>
              </div>
            </Link>
          </div>
        ))}
      </div>
    </>
  );
}
