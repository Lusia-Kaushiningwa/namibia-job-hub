import { useEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import Hero from "../components/Hero.jsx";
import PlatformCard from "../components/PlatformCard.jsx";
import ErrorAlert from "../components/ErrorAlert.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import { useApi } from "../hooks/useApi.js";
import { api } from "../lib/api.js";
import { PLATFORM_TYPES } from "../lib/constants.js";

export default function Explore() {
  const { user } = useAuth();
  const [params, setParams] = useSearchParams();
  const type = params.get("type") || "";
  const category = params.get("category") || "";
  const sort = params.get("sort") || "recommended";

  const [search, setSearch] = useState(params.get("q") || "");
  const [q, setQ] = useState(search);
  const [result, setResult] = useState({ websites: [], loading: true, error: null });
  const searchRef = useRef(null);

  const facets = useApi("/websites/facets");
  const cats = useApi("/categories");
  const industries = (cats.data?.categories || []).filter((c) => !c.is_general);

  const setParam = (key, value) => {
    const next = new URLSearchParams(params);
    if (value && value !== "recommended") next.set(key, value);
    else next.delete(key);
    setParams(next, { replace: true });
  };

  // Wait a moment after typing before searching.
  useEffect(() => {
    const t = setTimeout(() => setQ(search.trim()), 300);
    return () => clearTimeout(t);
  }, [search]);

  // Load the platforms whenever a filter changes (or the user logs in/out,
  // because logged-in users also receive their personal NEW counts).
  useEffect(() => {
    let cancelled = false;
    const qs = new URLSearchParams();
    if (q) qs.set("q", q);
    if (type) qs.set("type", type);
    if (category) qs.set("category", category);
    if (sort !== "recommended") qs.set("sort", sort);
    setResult((r) => ({ ...r, loading: true }));
    api
      .get(`/websites?${qs}`)
      .then((d) => !cancelled && setResult({ websites: d.websites, loading: false, error: null }))
      .catch((error) => !cancelled && setResult({ websites: [], loading: false, error }));
    return () => {
      cancelled = true;
    };
  }, [q, type, category, sort, user?.id]);

  const markVisited = (id) =>
    setResult((r) => ({
      ...r,
      websites: r.websites.map((w) => (w.id === id ? { ...w, new_vacancies: 0 } : w)),
    }));

  const scrollToSearch = () => searchRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  const total = facets.data?.total ?? 0;

  return (
    <>
      <Hero onExplore={scrollToSearch} />

      <section className="py-5" ref={searchRef} style={{ scrollMarginTop: 70 }}>
        <div className="container">
          <p className="njh-eyebrow text-njh">YOUR SEARCH STARTS HERE</p>
          <h2 className="njh-h2">Find your next connection.</h2>
          <p className="text-muted mb-4">Explore recruitment platforms that open doors across Namibia.</p>
          <div className="njh-count mb-4">{total} platforms to explore</div>

          {!user && (
            <div className="njh-tip mb-4">
              <Link to="/register" className="njh-link">Create a free account</Link> to see a personal “NEW” badge on
              each platform when it has fresh vacancies since your last visit.
            </div>
          )}

          <div className="row g-4">
            <aside className="col-lg-3">
              <div className="njh-filters">
                <h3 className="h6 mb-3">Filter platforms</h3>
                <input
                  type="search"
                  className="form-control mb-4"
                  placeholder="Search platforms…"
                  aria-label="Search platforms"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />

                <div className="njh-label">PLATFORM TYPE</div>
                <div className="mb-4">
                  <button className={`njh-filter-btn ${!type ? "active" : ""}`} onClick={() => setParam("type", "")}>
                    <span>All platforms</span>
                    <span className="njh-badge-count">{total}</span>
                  </button>
                  {PLATFORM_TYPES.map((t) => (
                    <button
                      key={t.key}
                      className={`njh-filter-btn ${type === t.key ? "active" : ""}`}
                      onClick={() => setParam("type", t.key)}
                    >
                      <span>{t.plural}</span>
                      <span className="njh-badge-count">{facets.data?.types?.[t.key] ?? 0}</span>
                    </button>
                  ))}
                </div>

                <div className="njh-label">INDUSTRY</div>
                <ul className="list-unstyled mb-4">
                  <li>
                    <label className="njh-radio">
                      <input type="radio" name="industry" checked={!category} onChange={() => setParam("category", "")} />
                      <span>All industries</span>
                    </label>
                  </li>
                  {industries.map((c) => (
                    <li key={c.id}>
                      <label className="njh-radio">
                        <input type="radio" name="industry" checked={category === c.slug} onChange={() => setParam("category", c.slug)} />
                        <span>{c.name}</span>
                      </label>
                    </li>
                  ))}
                </ul>

                <div className="njh-label">LOCATION</div>
                <div className="mb-4">Namibia</div>

                <div className="njh-cta-box">
                  <h4 className="h6">Know a platform we’re missing?</h4>
                  <p className="small mb-3">Help more Namibians find their next opportunity.</p>
                  <Link to="/submit" className="btn btn-njh btn-sm">Submit a platform</Link>
                </div>
              </div>
            </aside>

            <div className="col-lg-9">
              <div className="d-flex flex-wrap justify-content-between align-items-center mb-3 gap-2">
                <div>
                  Showing <strong>{result.websites.length}</strong> platforms
                </div>
                <div className="d-flex align-items-center gap-2">
                  <label htmlFor="sort" className="small text-muted mb-0">Sort by:</label>
                  <select id="sort" className="form-select form-select-sm w-auto" value={sort} onChange={(e) => setParam("sort", e.target.value)}>
                    <option value="recommended">Recommended</option>
                    <option value="az">Name: A–Z</option>
                    <option value="za">Name: Z–A</option>
                  </select>
                </div>
              </div>

              <ErrorAlert error={result.error} />

              {result.loading && result.websites.length === 0 ? (
                <div className="text-muted py-5 text-center">Loading platforms…</div>
              ) : result.websites.length === 0 && !result.error ? (
                <div className="text-center text-muted py-5">No platforms match your filters.</div>
              ) : (
                <div className="row g-4">
                  {result.websites.map((p) => (
                    <div className="col-md-6 col-xl-4" key={p.id}>
                      <PlatformCard platform={p} onVisited={markVisited} />
                    </div>
                  ))}
                </div>
              )}

              <p className="small text-muted mt-4">
                Applications are made on the original recruitment websites. Always check each platform’s requirements.
              </p>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
