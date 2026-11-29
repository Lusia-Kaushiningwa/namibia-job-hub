import { useState } from "react";
import ErrorAlert from "../../components/ErrorAlert.jsx";
import { useApi } from "../../hooks/useApi.js";
import { api } from "../../lib/api.js";
import { fmtDateTime } from "../../lib/constants.js";

export default function AdminVacancies() {
  const sites = useApi("/admin/websites");
  const [websiteId, setWebsiteId] = useState("");
  const list = useApi(`/admin/vacancies${websiteId ? `?website_id=${websiteId}` : ""}`);
  const [form, setForm] = useState({ website_id: "", title: "", url: "", expires_at: "" });
  const [error, setError] = useState(null);

  const add = async (e) => {
    e.preventDefault();
    setError(null);
    try {
      await api.post("/admin/vacancies", {
        website_id: Number(form.website_id),
        title: form.title,
        url: form.url || null,
        expires_at: form.expires_at || null,
      });
      setForm({ ...form, title: "", url: "", expires_at: "" });
      list.reload();
    } catch (err) {
      setError(err);
    }
  };
  const toggle = async (v) => {
    try {
      await api.patch(`/admin/vacancies/${v.id}`, { is_active: !v.is_active });
      list.reload();
    } catch (err) {
      setError(err);
    }
  };
  const remove = async (v) => {
    if (!window.confirm("Delete this vacancy?")) return;
    try {
      await api.del(`/admin/vacancies/${v.id}`);
      list.reload();
    } catch (err) {
      setError(err);
    }
  };

  return (
    <>
      <h2 className="h5 mb-3">Vacancies</h2>
      <p className="text-muted small">
        Vacancies you add here count as <strong>new</strong> for every user who hasn’t opened that website since. Websites with
        an RSS or API source are filled automatically (see Websites → Vacancy source).
      </p>
      <ErrorAlert error={error || list.error} />

      <form className="njh-panel mb-4" onSubmit={add}>
        <div className="row g-2 align-items-end">
          <div className="col-md-3">
            <label className="form-label small">Website</label>
            <select className="form-select" required value={form.website_id} onChange={(e) => setForm({ ...form, website_id: e.target.value })}>
              <option value="">Choose…</option>
              {sites.data?.websites.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}
            </select>
          </div>
          <div className="col-md-3">
            <label className="form-label small">Vacancy title</label>
            <input className="form-control" required minLength={3} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
          </div>
          <div className="col-md-3">
            <label className="form-label small">Link (optional)</label>
            <input type="url" className="form-control" placeholder="https://" value={form.url} onChange={(e) => setForm({ ...form, url: e.target.value })} />
          </div>
          <div className="col-md-2">
            <label className="form-label small">Closes (optional)</label>
            <input type="date" className="form-control" value={form.expires_at} onChange={(e) => setForm({ ...form, expires_at: e.target.value })} />
          </div>
          <div className="col-md-1"><button className="btn btn-njh w-100">Add</button></div>
        </div>
      </form>

      <div className="mb-3 d-flex align-items-center gap-2">
        <label className="small text-muted">Show:</label>
        <select className="form-select form-select-sm w-auto" value={websiteId} onChange={(e) => setWebsiteId(e.target.value)}>
          <option value="">All websites</option>
          {sites.data?.websites.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}
        </select>
      </div>

      <div className="table-responsive njh-table">
        <table className="table align-middle mb-0">
          <thead><tr><th>Title</th><th>Website</th><th>Detected</th><th>Source</th><th>Active</th><th></th></tr></thead>
          <tbody>
            {list.data?.vacancies.map((v) => (
              <tr key={v.id} className={v.is_active ? "" : "text-muted"}>
                <td>{v.url ? <a href={v.url} target="_blank" rel="noopener noreferrer" className="njh-link">{v.title}</a> : v.title}</td>
                <td>{v.website_name}</td>
                <td className="small">{fmtDateTime(v.detected_at)}</td>
                <td className="small">{v.source}</td>
                <td>{v.is_active ? "Yes" : "No"}</td>
                <td className="text-end text-nowrap">
                  <button className="btn btn-sm btn-outline-secondary me-1" onClick={() => toggle(v)}>{v.is_active ? "Hide" : "Show"}</button>
                  <button className="btn btn-sm btn-outline-danger" onClick={() => remove(v)}>Delete</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
