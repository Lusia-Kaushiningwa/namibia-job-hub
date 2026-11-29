import { Link } from "react-router-dom";
import ErrorAlert from "../components/ErrorAlert.jsx";
import { useApi } from "../hooks/useApi.js";
import { PLATFORM_TYPES } from "../lib/constants.js";

export default function Categories() {
  const cats = useApi("/categories");
  const facets = useApi("/websites/facets");
  const industries = (cats.data?.categories || []).filter((c) => !c.is_general);

  return (
    <section className="py-5">
      <div className="container">
        <p className="njh-eyebrow text-njh">BROWSE</p>
        <h1 className="njh-h2">Categories</h1>
        <p className="text-muted mb-5">Browse recruitment platforms by type and by industry.</p>
        <ErrorAlert error={cats.error || facets.error} />

        <h2 className="h5 mb-3">By platform type</h2>
        <div className="row g-3 mb-5">
          {PLATFORM_TYPES.map((t) => (
            <div className="col-6 col-md-4 col-lg-3" key={t.key}>
              <Link to={`/?type=${t.key}`} className="text-decoration-none">
                <div className="njh-card card h-100">
                  <div className="card-body">
                    <div className="fw-bold text-dark">{t.plural}</div>
                    <div className="text-muted small">{facets.data?.types?.[t.key] ?? 0} platforms</div>
                  </div>
                </div>
              </Link>
            </div>
          ))}
        </div>

        <h2 className="h5 mb-3">By industry</h2>
        <div className="row g-3">
          {industries.map((c) => (
            <div className="col-6 col-md-4 col-lg-3" key={c.id}>
              <Link to={`/?category=${c.slug}`} className="text-decoration-none">
                <div className="njh-card card h-100">
                  <div className="card-body">
                    <div className="fw-bold text-dark">{c.name}</div>
                    <div className="text-muted small">{c.website_count} platforms</div>
                  </div>
                </div>
              </Link>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
