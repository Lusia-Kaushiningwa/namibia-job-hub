import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";
import { api } from "../lib/api.js";
import { hostOf, initials, typeLabel } from "../lib/constants.js";
import NewBadge from "./NewBadge.jsx";

// Opens the recruitment website in a new tab. For logged-in users the visit is
// recorded first, so the NEW badge for THIS website resets (other websites are
// not affected). The portal only knows the user opened the link, not that they
// actually read the vacancies.
export function useVisit(onVisited) {
  const { user } = useAuth();
  return (event, website) => {
    if (!user) return; // normal link behaviour
    event.preventDefault();
    window.open(website.url, "_blank", "noopener,noreferrer");
    api
      .post(`/tracking/visit/${website.id}`)
      .then(() => onVisited?.(website.id))
      .catch(() => {});
  };
}

export default function PlatformCard({ platform: p, onVisited }) {
  const visit = useVisit(onVisited);
  const industries = p.categories.map((c) => c.name).join(", ") || "General";

  return (
    <div className="card njh-card h-100">
      <div className="card-body d-flex flex-column">
        <div className="d-flex align-items-center justify-content-between mb-3 gap-2">
          <span className="njh-avatar">{initials(p.name)}</span>
          <div className="d-flex align-items-center gap-2 flex-wrap justify-content-end">
            <NewBadge count={p.new_vacancies} />
            <span className="njh-pill">{typeLabel(p.platform_type)}</span>
          </div>
        </div>
        <h3 className="h5 mb-0">{p.name}</h3>
        <div className="njh-domain mb-2">{hostOf(p.url)}</div>
        <p className="text-muted flex-grow-1">{p.description}</p>
        <div className="njh-meta mb-3">
          <span>{p.geographic_coverage}</span>
          <span>{industries}</span>
        </div>
        <div className="d-flex gap-2 align-items-center">
          <Link to={`/platforms/${p.id}`} className="btn btn-link njh-link p-0">
            View details
          </Link>
          <a
            href={p.url}
            target="_blank"
            rel="noopener noreferrer"
            onClick={(e) => visit(e, p)}
            className="btn btn-njh btn-sm ms-auto"
          >
            Visit website
          </a>
        </div>
      </div>
    </div>
  );
}
