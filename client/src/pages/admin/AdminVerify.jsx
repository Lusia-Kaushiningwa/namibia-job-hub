import { useState } from "react";
import ErrorAlert from "../../components/ErrorAlert.jsx";
import { useApi } from "../../hooks/useApi.js";
import { api } from "../../lib/api.js";
import { fmtDateTime } from "../../lib/constants.js";

export default function AdminVerify() {
  const sites = useApi("/admin/websites");
  const [busy, setBusy] = useState(null); // website id, or "all"
  const [error, setError] = useState(null);
  const [logs, setLogs] = useState(null);

  const run = async (id) => {
    setBusy(id);
    setError(null);
    try {
      await api.post(id === "all" ? "/admin/websites/verify-all" : `/admin/websites/${id}/verify`);
      sites.reload();
    } catch (e) {
      setError(e);
    } finally {
      setBusy(null);
    }
  };
  const showLogs = async (w) => {
    try {
      const r = await api.get(`/admin/websites/${w.id}/logs`);
      setLogs({ website: w, items: r.logs });
    } catch (e) {
      setError(e);
    }
  };

  return (
    <>
      <div className="d-flex justify-content-between align-items-center mb-3">
        <h2 className="h5 mb-0">Verify website links</h2>
        <button className="btn btn-njh btn-sm" disabled={busy !== null} onClick={() => run("all")}>
          {busy === "all" ? "Checking all…" : "Check all websites"}
        </button>
      </div>
      <p className="text-muted small">
        Each check requests the website and records whether it responded. Results are kept as a history.
      </p>
      <ErrorAlert error={error || sites.error} />

      {logs && (
        <div className="njh-panel mb-3">
          <div className="d-flex justify-content-between">
            <h3 className="h6">History for {logs.website.name}</h3>
            <button className="btn-close" aria-label="Close" onClick={() => setLogs(null)} />
          </div>
          {logs.items.length === 0 ? (
            <p className="small text-muted mb-0">No checks yet.</p>
          ) : (
            <ul className="small mb-0">
              {logs.items.map((l) => (
                <li key={l.id}>
                  {fmtDateTime(l.checked_at)} — {l.ok ? "OK" : "PROBLEM"} {l.status_code ? `(HTTP ${l.status_code})` : ""} {l.response_ms} ms — {l.message}
                  {l.checked_by ? ` · by ${l.checked_by}` : ""}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      <div className="table-responsive njh-table">
        <table className="table align-middle mb-0">
          <thead><tr><th>Website</th><th>Status</th><th>Last verified</th><th></th></tr></thead>
          <tbody>
            {sites.data?.websites.map((w) => (
              <tr key={w.id}>
                <td>
                  <div className="fw-medium">{w.name}</div>
                  <a href={w.url} target="_blank" rel="noopener noreferrer" className="njh-domain">{w.url}</a>
                </td>
                <td>
                  {w.link_status === "ok" && <span className="badge text-bg-success">Working</span>}
                  {w.link_status === "broken" && <span className="badge text-bg-danger">Problem</span>}
                  {w.link_status === "unknown" && <span className="badge text-bg-light">Not checked</span>}
                </td>
                <td className="small">{fmtDateTime(w.last_verified_at)}</td>
                <td className="text-end text-nowrap">
                  <button className="btn btn-sm btn-outline-secondary me-1" disabled={busy !== null} onClick={() => run(w.id)}>
                    {busy === w.id ? "Checking…" : "Check"}
                  </button>
                  <button className="btn btn-sm btn-outline-secondary" onClick={() => showLogs(w)}>History</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
