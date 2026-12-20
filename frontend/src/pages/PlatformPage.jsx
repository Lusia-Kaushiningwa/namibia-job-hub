import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import api, { errorText } from "../api.js";
import { useAuth } from "../context/AuthContext.jsx";
import { markVisited } from "../visits.js";
import Stars from "../components/Stars.jsx";

const date = (d) => new Date(d).toLocaleDateString();

export default function PlatformPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const [p, setP] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    try {
      const [a, b] = await Promise.all([api.get(`/platforms/${id}`), api.get(`/platforms/${id}/reviews`)]);
      setP(a.data);
      setReviews(b.data);
    } catch (e) {
      setError(errorText(e));
    }
  }, [id]);
  useEffect(() => { load(); }, [load]);
  useEffect(() => { markVisited(id); }, [id]);

  if (error) return <div className="msg">{error} <Link to="/">Back to directory</Link></div>;
  if (!p) return <p className="muted">Loading…</p>;

  const isOwner = user?.role === "admin" || (user?.id === p.owner_id && user.role === "platform_owner");
  const tender = p.hub === "tenders";
  const mine = reviews.find((r) => r.user_id === user?.id);

  return (
    <article className="detail">
      <Link to={p.hub === "tenders" ? "/tenders" : "/jobs"} className="muted small">← Back to directory</Link>
      <div className="row start" style={{ marginTop: 12 }}>
        {p.logo_url && <img className="logo big" src={p.logo_url} alt="" />}
        <div>
          <span className="tag">{p.category}</span>
          <h2>{p.name}</h2>
        </div>
      </div>
      <p>{p.description}</p>
      <p className="muted small">📍 {p.coverage} · <Stars value={p.avg_rating} /> {p.review_count ? `${p.avg_rating.toFixed(1)} from ${p.review_count} review${p.review_count > 1 ? "s" : ""}` : "No ratings yet"}</p>
      <a className="btn primary" href={p.url} target="_blank" rel="noopener noreferrer">Visit website ↗</a>

      <h3>{tender ? "Latest tenders" : "Latest vacancies"}</h3>
      {p.vacancies.length === 0 ? <p className="muted small">Nothing posted yet.</p> : p.vacancies.map((v) => (
        <div className="line small" key={v.id}>
          {v.url ? <a href={v.url} target="_blank" rel="noopener noreferrer">{v.title}</a> : v.title}
          <span className="muted"> · {date(v.created_at)}</span>
        </div>
      ))}
      {isOwner && <VacancyForm id={id} onDone={load} tender={tender} />}

      <h3>Ratings &amp; reviews</h3>
      {user?.role === "job_seeker" ? (
        <ReviewForm id={id} existing={mine} onDone={load} />
      ) : (
        <p className="msg small">
          {isOwner ? "You can read and reply to reviews of your platform below."
            : user ? "Only job seekers can rate and review platforms."
            : <>Please <Link to="/auth?mode=login">log in</Link> or <Link to="/auth?mode=register">register</Link> as a job seeker to rate and review.</>}
        </p>
      )}
      {reviews.map((r) => (
        <div className="line" key={r.id}>
          <div className="row"><b>{r.user_name}</b><Stars value={r.rating} /></div>
          <p>{r.comment}</p>
          {r.owner_reply && <div className="reply small"><b>Owner response</b><br />{r.owner_reply}</div>}
          {isOwner && <ReplyForm review={r} onDone={load} />}
        </div>
      ))}
    </article>
  );
}

function useSubmit(action, onDone) {
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const run = async (e) => {
    e.preventDefault();
    const form = e.currentTarget;
    setBusy(true); setErr("");
    try { await action(Object.fromEntries(new FormData(form))); form.reset(); onDone(); }
    catch (ex) { setErr(errorText(ex)); }
    finally { setBusy(false); }
  };
  return { run, err, busy };
}

function VacancyForm({ id, onDone, tender }) {
  const { run, err, busy } = useSubmit((d) => api.post(`/platforms/${id}/vacancies`, d), onDone);
  return (
    <form className="box" onSubmit={run}>
      <b className="small">{tender ? "Post a new tender" : "Post a new vacancy"} (shows a “new” badge to visitors)</b>
      <div className="cols"><input name="title" required maxLength={140} placeholder={tender ? "Tender title" : "Vacancy title"} /><input name="url" type="url" placeholder="Link (https://…, optional)" /></div>
      <button className="btn primary" disabled={busy}>Post</button>
      {err && <p className="err">{err}</p>}
    </form>
  );
}

function ReviewForm({ id, existing, onDone }) {
  const [rating, setRating] = useState(existing?.rating || 0);
  const { run, err, busy } = useSubmit((d) => api.post(`/platforms/${id}/reviews`, { rating, comment: d.comment }), onDone);
  return (
    <form className="box" onSubmit={run}>
      <Stars value={rating} onChange={setRating} />
      <textarea name="comment" required maxLength={600} defaultValue={existing?.comment} placeholder="Share your experience with this platform…" />
      <button className="btn primary" disabled={busy || !rating}>{existing ? "Update review" : "Submit review"}</button>
      {err && <p className="err">{err}</p>}
    </form>
  );
}

function ReplyForm({ review, onDone }) {
  const { run, err, busy } = useSubmit((d) => api.put(`/reviews/${review.id}/reply`, d), onDone);
  return (
    <form onSubmit={run} className="reply-form">
      <input name="reply" required maxLength={500} defaultValue={review.owner_reply || ""} placeholder={review.owner_reply ? "Edit your response" : "Respond to this review"} />
      <button className="btn" disabled={busy}>Reply</button>
      {err && <p className="err">{err}</p>}
    </form>
  );
}
