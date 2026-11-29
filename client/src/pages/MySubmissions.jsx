import { Link, useLocation } from "react-router-dom";
import ErrorAlert from "../components/ErrorAlert.jsx";
import { useApi } from "../hooks/useApi.js";
import { fmtDate, typeLabel } from "../lib/constants.js";

export const STATUS_BADGE = {
  pending: "text-bg-warning",
  approved: "text-bg-success",
  rejected: "text-bg-danger",
};

export default function MySubmissions() {
  const { data, error, loading } = useApi("/submissions/mine");
  const location = useLocation();

  return (
    <section className="py-5">
      <div className="container">
        <p className="njh-eyebrow text-njh">MY SUBMISSIONS</p>
        <h1 className="njh-h2">Platforms you suggested</h1>
        {location.state?.submitted && (
          <div className="alert alert-success">Thank you! Your submission is now pending review.</div>
        )}
        <ErrorAlert error={error} />
        {loading && <div className="text-muted">Loading…</div>}
        {data && data.submissions.length === 0 && (
          <p className="text-muted">
            You haven’t submitted anything yet. <Link to="/submit" className="njh-link">Submit a platform</Link>
          </p>
        )}
        {data && data.submissions.length > 0 && (
          <div className="table-responsive njh-table">
            <table className="table align-middle mb-0">
              <thead>
                <tr><th>Platform</th><th>Type</th><th>Submitted</th><th>Status</th><th>Reviewer note</th></tr>
              </thead>
              <tbody>
                {data.submissions.map((s) => (
                  <tr key={s.id}>
                    <td>
                      <div className="fw-medium">{s.name}</div>
                      <div className="njh-domain">{s.url}</div>
                    </td>
                    <td>{typeLabel(s.platform_type)}</td>
                    <td className="small">{fmtDate(s.created_at)}</td>
                    <td>
                      <span className={`badge ${STATUS_BADGE[s.status]}`}>{s.status}</span>
                      {s.status === "approved" && s.website_id && (
                        <div><Link to={`/platforms/${s.website_id}`} className="njh-link small">View listing</Link></div>
                      )}
                    </td>
                    <td className="small text-muted">{s.admin_notes || "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
}
