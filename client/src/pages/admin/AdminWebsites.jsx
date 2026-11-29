import { useState } from "react";
import ErrorAlert from "../../components/ErrorAlert.jsx";
import WebsiteForm from "../../components/WebsiteForm.jsx";
import { useApi } from "../../hooks/useApi.js";
import { api } from "../../lib/api.js";
import { hostOf, typeLabel } from "../../lib/constants.js";

export default function AdminWebsites() {
  const sites = useApi("/admin/websites");
  const cats = useApi("/categories");
  const [editing, setEditing] = useState(null); // null | "new" | website
  const [error, setError] = useState(null);
  const [sourceFor, setSourceFor] = useState(null);

  const remove = async (w) => {
    if (!window.confirm(`Delete "${w.name}"? This also removes its vacancies and visit history.`)) return;
    setError(null);
    try {
      await api.del(`/admin/websites/${w.id}`);
      sites.reload();
    } catch (e) {
      setError(e);
    }
  };

  if (editing) {
    const isNew = editing === "new";
    return (
      <div className="njh-panel">
        <h2 className="h5 mb-3">{isNew ? "Add a recruitment website" : `Edit ${editing.name}`}</h2>
        <WebsiteForm
          admin
          initial={isNew ? null : editing}
          categories={cats.data?.categories || []}
          submitLabel={isNew ? "Add website" : "Save changes"}
          onCancel={() => setEditing(null)}
          onSubmit={async (payload) => {
            if (isNew) await api.post("/admin/websites", payload);
            else await api.put(`/admin/websites/${editing.id}`, payload);
            setEditing(null);
            sites.reload();
          }}
        />
      </div>
    );
  }

  return (
    <>
      <div className="d-flex justify-content-between align-items-center mb-3">
        <h2 className="h5 mb-0">Recruitment websites</h2>
        <button className="btn btn-njh btn-sm" onClick={() => setEditing("new")}>Add website</button>
      </div>
      <ErrorAlert error={error || sites.error} />
      {sourceFor && <SourcePanel website={sourceFor} onClose={() => setSourceFor(null)} />}
      <div className="table-responsive njh-table">
        <table className="table align-middle mb-0">
          <thead>
            <tr><th>Name</th><th>Type</th><th>Visible</th><th>Link</th><th></th></tr>
          </thead>
          <tbody>
            {sites.data?.websites.map((w) => (
              <tr key={w.id}>
                <td>
                  <div className="fw-medium">{w.name}</div>
                  <div className="njh-domain">{hostOf(w.url)}</div>
                </td>
                <td>{typeLabel(w.platform_type)}</td>
                <td>{w.is_active ? "Yes" : <span className="badge text-bg-secondary">Hidden</span>}</td>
                <td>
                  {w.link_status === "ok" && <span className="badge text-bg-success">OK</span>}
                  {w.link_status === "broken" && <span className="badge text-bg-danger">Broken</span>}
                  {w.link_status === "unknown" && <span className="badge text-bg-light">Not checked</span>}
                </td>
                <td className="text-end text-nowrap">
                  <button className="btn btn-sm btn-outline-secondary me-1" onClick={() => setSourceFor(w)}>Vacancy source</button>
                  <button className="btn btn-sm btn-outline-secondary me-1" onClick={() => setEditing(w)}>Edit</button>
                  <button className="btn btn-sm btn-outline-danger" onClick={() => remove(w)}>Delete</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}

// How vacancies are collected for one website: manual, RSS or JSON API.
function SourcePanel({ website, onClose }) {
  const src = useApi(`/admin/websites/${website.id}/source`);
  const [form, setForm] = useState(null);
  const [msg, setMsg] = useState(null);
  const [error, setError] = useState(null);

  const current = form || src.data?.source;
  if (!current) return null;
  const set = (k) => (e) => setForm({ ...current, [k]: e.target.type === "checkbox" ? e.target.checked : e.target.value });

  const save = async () => {
    setError(null);
    setMsg(null);
    try {
      await api.put(`/admin/websites/${website.id}/source`, {
        method: current.method,
        source_url: current.source_url || null,
        is_active: current.is_active,
      });
      setMsg("Saved.");
      src.reload();
    } catch (e) {
      setError(e);
    }
  };
  const sync = async () => {
    setError(null);
    setMsg(null);
    try {
      const r = await api.post(`/admin/websites/${website.id}/sync`);
      setMsg(`Checked the source: ${r.found} found, ${r.inserted} new.`);
      src.reload();
    } catch (e) {
      setError(e);
    }
  };

  return (
    <div className="njh-panel mb-3">
      <div className="d-flex justify-content-between">
        <h3 className="h6">Vacancy source for {website.name}</h3>
        <button className="btn-close" aria-label="Close" onClick={onClose} />
      </div>
      <p className="small text-muted">
        Not every website offers a feed. Use <strong>manual</strong> and add vacancies yourself, or point to an
        <strong> RSS/Atom feed</strong> or a <strong>JSON API</strong> that the website allows you to read.
      </p>
      <ErrorAlert error={error} />
      {msg && <div className="alert alert-success py-2">{msg}</div>}
      <div className="row g-2 align-items-end">
        <div className="col-md-3">
          <label className="form-label small">Method</label>
          <select className="form-select" value={current.method} onChange={set("method")}>
            <option value="manual">Manual updates</option>
            <option value="rss">RSS / Atom feed</option>
            <option value="api">JSON API</option>
          </select>
        </div>
        <div className="col-md-5">
          <label className="form-label small">Source URL</label>
          <input className="form-control" disabled={current.method === "manual"} value={current.source_url || ""} onChange={set("source_url")} placeholder="https://…/feed" />
        </div>
        <div className="col-md-4 d-flex gap-2">
          <button className="btn btn-njh" onClick={save}>Save</button>
          <button className="btn btn-outline-secondary" disabled={current.method === "manual" || !src.data?.source?.id} onClick={sync}>
            Check now
          </button>
        </div>
      </div>
      {src.data?.source?.last_checked_at && (
        <div className="small text-muted mt-2">Last result: {src.data.source.last_status}</div>
      )}
    </div>
  );
}
