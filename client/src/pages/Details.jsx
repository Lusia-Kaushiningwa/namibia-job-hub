import { Link, useParams } from "react-router-dom";
import ErrorAlert from "../components/ErrorAlert.jsx";
import NewBadge from "../components/NewBadge.jsx";
import { useVisit } from "../components/PlatformCard.jsx";
import { useApi } from "../hooks/useApi.js";
import { fmtDate, hostOf, initials, typeLabel } from "../lib/constants.js";

const yesNo = (v) => (v ? "Yes" : "No");

export default function Details() {
  const { id } = useParams();
  const { data, error, loading, reload } = useApi(`/websites/${id}`);
  const visit = useVisit(() => reload());

  if (loading && !data) return <div className="container py-5 text-muted">Loading…</div>;
  if (error)
    return (
      <div className="container py-5">
        <ErrorAlert error={error} />
        <Link to="/" className="njh-link">← Back to all platforms</Link>
      </div>
    );

  const p = data.website;
  return (
    <section className="py-5">
      <div className="container" style={{ maxWidth: 860 }}>
        <Link to="/" className="njh-link small">← Back to all platforms</Link>
        <div className="d-flex align-items-center gap-3 mt-3 mb-2 flex-wrap">
          <span className="njh-avatar">{initials(p.name)}</span>
          <span className="njh-pill">{typeLabel(p.platform_type)}</span>
          <NewBadge count={p.new_vacancies} />
        </div>
        <h1 className="njh-h2 mb-1">{p.name}</h1>
        <div className="njh-domain mb-3">{hostOf(p.url)}</div>
        <p className="lead">{p.description}</p>

        <dl className="row njh-dl">
          <dt className="col-sm-4">Organisation</dt>
          <dd className="col-sm-8">{p.organization_name || "—"}</dd>
          <dt className="col-sm-4">Industry</dt>
          <dd className="col-sm-8">{p.categories.map((c) => c.name).join(", ") || "General"}</dd>
          <dt className="col-sm-4">Sector</dt>
          <dd className="col-sm-8">{p.sector === "public" ? "Government / public" : "Private"}</dd>
          <dt className="col-sm-4">Geographic coverage</dt>
          <dd className="col-sm-8">{p.geographic_coverage} ({p.coverage})</dd>
          <dt className="col-sm-4">How to apply</dt>
          <dd className="col-sm-8">{p.application_method}</dd>
          <dt className="col-sm-4">Registration required</dt>
          <dd className="col-sm-8">{yesNo(p.registration_required)}</dd>
          <dt className="col-sm-4">CV uploads supported</dt>
          <dd className="col-sm-8">{yesNo(p.cv_upload_supported)}</dd>
          <dt className="col-sm-4">Last verified</dt>
          <dd className="col-sm-8">
            {fmtDate(p.last_verified_at)}{" "}
            {p.link_status === "ok" && <span className="badge text-bg-success">Link working</span>}
            {p.link_status === "broken" && <span className="badge text-bg-danger">Link problem</span>}
          </dd>
        </dl>

        <a href={p.url} target="_blank" rel="noopener noreferrer" onClick={(e) => visit(e, p)} className="btn btn-njh">
          Visit website
        </a>

        {data.vacancies.length > 0 && (
          <div className="mt-5">
            <h2 className="h5">Recently detected vacancies</h2>
            <ul className="list-group">
              {data.vacancies.map((v) => (
                <li key={v.id} className="list-group-item d-flex justify-content-between align-items-center gap-3">
                  <span>
                    {v.url ? (
                      <a href={v.url} target="_blank" rel="noopener noreferrer" className="njh-link">{v.title}</a>
                    ) : (
                      v.title
                    )}
                  </span>
                  <span className="small text-muted text-nowrap">{fmtDate(v.posted_at || v.detected_at)}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        <p className="small text-muted mt-4">
          Applications are made on the original recruitment websites. Always check each platform’s requirements.
        </p>
      </div>
    </section>
  );
}
