import { useState } from "react";
import { Link } from "react-router-dom";
import { countNew, markVisited } from "../visits.js";

export default function PlatformCard({ p }) {
  const rated = p.review_count > 0;
  const [, refresh] = useState(0);
  const fresh = countNew(p);
  const visit = () => { markVisited(p.id); refresh((n) => n + 1); };
  const noun = p.hub === "tenders" ? "tender" : "post";
  return (
    <article className="card pcard">
      <div className="row">
        <span className="tag">{p.category}</span>
        <span className="muted small">📍 {p.coverage}</span>
      </div>

      <div className="row title-row">
        <h3>
          {p.logo_url && <img className="logo" src={p.logo_url} alt="" />}
          <Link to={`/platforms/${p.id}`}>{p.name}</Link>
        </h3>
        {fresh > 0 && <span className="badge" title={`New ${noun}s since your last visit`}>🔔 {fresh} new</span>}
      </div>

      <div className="rating small">
        <span className={`rstar ${rated ? "on" : ""}`}>{rated ? "★" : "☆"}</span>
        <b>{rated ? p.avg_rating.toFixed(1) : "New"}</b>
        <span className="muted">({p.review_count} review{p.review_count === 1 ? "" : "s"})</span>
      </div>

      <p className="muted desc">{p.description}</p>

      {p.tags?.length > 0 && (
        <div className="tags">{p.tags.map((t) => <span key={t}>{t}</span>)}</div>
      )}

      <div className="foot">
        <Link to={`/platforms/${p.id}`} className="foot-link muted">💬 Reviews &amp; rate</Link>
        <a href={p.url} onClick={visit} target="_blank" rel="noopener noreferrer" className="foot-link strong">Visit platform ↗</a>
      </div>
    </article>
  );
}
