import { useEffect, useState } from "react";
import api from "../api.js";
import PlatformCard from "../components/PlatformCard.jsx";
import { useAuth } from "../context/AuthContext.jsx";

const COPY = {
  jobs: { title: "Find every opportunity.", lead: "Discover Namibia’s recruitment and job vacancy platforms in one place.", search: "Search job websites, industries…" },
  tenders: { title: "Find tenders.", lead: "See where Namibian tenders are published, with a link to each source.", search: "Search tender platforms…" },
};

export default function Home({ hub }) {
  const copy = COPY[hub];
  const { user } = useAuth();
  const [cats, setCats] = useState([]);
  const [catErr, setCatErr] = useState("");
  const [category, setCategory] = useState(null);
  const [q, setQ] = useState("");
  const [platforms, setPlatforms] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get("/categories").then((r) => setCats(r.data.filter((c) => c.hub === hub))).catch(() => setCatErr("Couldn’t load categories. Check that the API is running and the database tables exist."));
  }, []);

  // Re-fetch when the filter or search changes (search is debounced).
  useEffect(() => {
    const t = setTimeout(() => {
      setLoading(true);
      api.get("/platforms", { params: { hub, category, q } })
        .then((r) => setPlatforms(r.data))
        .finally(() => setLoading(false));
    }, 250);
    return () => clearTimeout(t);
  }, [hub, category, q, user]);

  const total = cats.reduce((n, c) => n + c.count, 0);

  return (
    <>
      <header className="band page-head">
        <div className="wrap"><h1>{copy.title}</h1><p>{copy.lead}</p></div>
      </header>
      <div className="wrap">
      <section className="hero">
        <div className="searchbox">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="M20 20l-3.5-3.5" /></svg>
          <input className="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={copy.search} aria-label="Search platforms" />
        </div>
        <div className="chips">
          <button className={`chip ${category === null ? "on" : ""}`} onClick={() => setCategory(null)}>All platforms <span>{total}</span></button>
          {cats.map((c) => (
            <button key={c.id} className={`chip ${category === c.id ? "on" : ""}`} onClick={() => setCategory(c.id)}>
              {c.name} <span>{c.count}</span>
            </button>
          ))}
        </div>
      </section>

      <section>
        {catErr && <p className="err">{catErr}</p>}
        <p className="muted small">Showing {platforms.length} of {total} platforms</p>
        {loading ? <p className="muted">Loading…</p> : platforms.length === 0 ? (
          <div className="msg">No platforms match yet. Platforms appear here once an administrator approves them.</div>
        ) : (
          <div className="grid">{platforms.map((p) => <PlatformCard key={p.id} p={p} />)}</div>
        )}
      </section>
      </div>
    </>
  );
}
