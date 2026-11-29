import { useState } from "react";
import ErrorAlert from "../../components/ErrorAlert.jsx";
import { useApi } from "../../hooks/useApi.js";
import { api } from "../../lib/api.js";
import { fmtDate, typeLabel } from "../../lib/constants.js";
import { STATUS_BADGE } from "../MySubmissions.jsx";

export default function AdminSubmissions() {
  const [status, setStatus] = useState("pending");
  const { data, error, loading, reload } = useApi(`/admin/submissions?status=${status}`);
  const [actionError, setActionError] = useState(null);

  const act = async (fn) => {
    setActionError(null);
    try {
      await fn();
      reload();
    } catch (e) {
      setActionError(e);
    }
  };
  const approve = (s) => act(() => api.post(`/admin/submissions/${s.id}/approve`, {}));
  const reject = (s) => {
    const reason = window.prompt(`Reject "${s.name}"? Optionally give the user a reason:`, "");
    if (reason === null) return;
    return act(() => api.post(`/admin/submissions/${s.id}/reject`, { admin_notes: reason }));
  };

  return (
    <>
      <div className="d-flex flex-wrap gap-2 align-items-center mb-3">
        <h2 className="h5 mb-0 me-3">Submissions</h2>
        {["pending", "approved", "rejected", ""].map((s) => (
          <button key={s || "all"} className={`btn btn-sm ${status === s ? "btn-njh" : "btn-outline-secondary"}`} onClick={() => setStatus(s)}>
            {s || "all"}
          </button>
        ))}
      </div>
      <ErrorAlert error={error || actionError} />
      {loading && !data && <div className="text-muted">Loading…</div>}
      {data?.submissions.length === 0 && <p className="text-muted">Nothing here.</p>}
      <div className="d-grid gap-3">
        {data?.submissions.map((s) => (
          <div className="njh-panel" key={s.id}>
            <div className="d-flex justify-content-between flex-wrap gap-2">
              <div>
                <h3 className="h6 mb-0">{s.name}</h3>
                <a href={s.url} target="_blank" rel="noopener noreferrer" className="njh-link small">{s.url}</a>
              </div>
              <div className="text-end">
                <span className={`badge ${STATUS_BADGE[s.status]}`}>{s.status}</span>
                <div className="small text-muted">{fmtDate(s.created_at)}</div>
              </div>
            </div>
            <p className="my-2">{s.description}</p>
            <div className="small text-muted">
              {typeLabel(s.platform_type)} · {s.sector} sector · {s.coverage} · registration {s.registration_required ? "required" : "not required"} · CV upload {s.cv_upload_supported ? "yes" : "no"}
            </div>
            <div className="small text-muted">Submitted by {s.submitted_by} ({s.submitted_by_email})</div>
            {s.notes && <div className="small mt-1"><strong>User note:</strong> {s.notes}</div>}
            {s.admin_notes && <div className="small mt-1"><strong>Reviewer note:</strong> {s.admin_notes}</div>}
            {s.status === "pending" && (
              <div className="d-flex gap-2 mt-3">
                <button className="btn btn-njh btn-sm" onClick={() => approve(s)}>Approve &amp; publish</button>
                <button className="btn btn-outline-danger btn-sm" onClick={() => reject(s)}>Reject</button>
              </div>
            )}
          </div>
        ))}
      </div>
    </>
  );
}
