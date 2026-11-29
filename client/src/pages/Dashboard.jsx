import { Link } from "react-router-dom";
import ErrorAlert from "../components/ErrorAlert.jsx";
import NewBadge from "../components/NewBadge.jsx";
import { useVisit } from "../components/PlatformCard.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import { useApi } from "../hooks/useApi.js";
import { fmtDateTime, hostOf, typeLabel } from "../lib/constants.js";

// Personalised vacancy tracking: one row per recruitment website.
export default function Dashboard() {
  const { user } = useAuth();
  const { data, error, loading, reload } = useApi("/tracking");
  const visit = useVisit(() => reload());

  return (
    <section className="py-5">
      <div className="container">
        <p className="njh-eyebrow text-njh">MY DASHBOARD</p>
        <h1 className="njh-h2">Hello, {user.name.split(" ")[0]}</h1>
        <p className="text-muted">
          New vacancies detected on each platform since you last opened it through Namibia Job Hub. Your tracking
          is saved to your account, so it is the same on every device.
        </p>

        <div className="d-flex flex-wrap gap-2 mb-4">
          <Link to="/submit" className="btn btn-njh btn-sm">Submit a platform</Link>
          <Link to="/my-submissions" className="btn btn-outline-secondary btn-sm">My submissions</Link>
        </div>

        <ErrorAlert error={error} />
        {loading && !data && <div className="text-muted">Loading…</div>}

        {data && (
          <>
            <div className="njh-count mb-3">
              {data.total_new} new {data.total_new === 1 ? "vacancy" : "vacancies"} across {data.websites.length} platforms
            </div>
            <div className="table-responsive njh-table">
              <table className="table align-middle mb-0">
                <thead>
                  <tr>
                    <th>Platform</th>
                    <th>Type</th>
                    <th>New vacancies</th>
                    <th>Last opened by you</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {data.websites.map((w) => (
                    <tr key={w.id}>
                      <td>
                        <Link to={`/platforms/${w.id}`} className="njh-link">{w.name}</Link>
                        <div className="njh-domain">{hostOf(w.url)}</div>
                      </td>
                      <td>{typeLabel(w.platform_type)}</td>
                      <td><NewBadge count={w.new_vacancies} /></td>
                      <td className="small text-muted">{w.last_visited_at ? fmtDateTime(w.last_visited_at) : "Not yet"}</td>
                      <td className="text-end">
                        <a href={w.url} target="_blank" rel="noopener noreferrer" onClick={(e) => visit(e, w)} className="btn btn-njh btn-sm">
                          Visit website
                        </a>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>
    </section>
  );
}
