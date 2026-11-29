import { useState } from "react";
import { PLATFORM_TYPES } from "../lib/constants.js";
import ErrorAlert from "./ErrorAlert.jsx";

const blank = {
  name: "",
  url: "",
  description: "",
  platform_type: "job_board",
  sector: "private",
  coverage: "local",
  geographic_coverage: "Namibia",
  application_method: "Apply on the original website",
  organization_name: "",
  category_ids: [],
  registration_required: false,
  cv_upload_supported: false,
  is_active: true,
  notes: "",
};

// Used by registered users (submit a platform) and by administrators (add/edit).
export default function WebsiteForm({ initial, categories = [], onSubmit, onCancel, submitLabel, admin = false }) {
  const [form, setForm] = useState(() => ({
    ...blank,
    ...(initial || {}),
    organization_name: initial?.organization_name || "",
    category_ids: initial?.categories ? initial.categories.map((c) => c.id) : initial?.category_ids || [],
  }));
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);

  const set = (key) => (e) =>
    setForm({ ...form, [key]: e.target.type === "checkbox" ? e.target.checked : e.target.value });

  const toggleCategory = (id) =>
    setForm({
      ...form,
      category_ids: form.category_ids.includes(id)
        ? form.category_ids.filter((x) => x !== id)
        : [...form.category_ids, id],
    });

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const payload = {
        name: form.name,
        url: form.url,
        description: form.description,
        platform_type: form.platform_type,
        sector: form.sector,
        coverage: form.coverage,
        geographic_coverage: form.geographic_coverage,
        application_method: form.application_method,
        organization_name: form.organization_name || null,
        category_ids: form.category_ids,
        registration_required: form.registration_required,
        cv_upload_supported: form.cv_upload_supported,
      };
      if (admin) payload.is_active = form.is_active;
      else payload.notes = form.notes || null;
      await onSubmit(payload);
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit}>
      <ErrorAlert error={error} />
      <div className="row">
        <div className="col-md-6 mb-3">
          <label className="form-label">Platform name *</label>
          <input className="form-control" required value={form.name} onChange={set("name")} />
        </div>
        <div className="col-md-6 mb-3">
          <label className="form-label">Website URL *</label>
          <input type="url" className="form-control" placeholder="https://" required value={form.url} onChange={set("url")} />
        </div>
      </div>
      <div className="mb-3">
        <label className="form-label">Description * (10–1000 characters)</label>
        <textarea className="form-control" rows={3} required value={form.description} onChange={set("description")} />
      </div>
      <div className="row">
        <div className="col-md-4 mb-3">
          <label className="form-label">Platform type</label>
          <select className="form-select" value={form.platform_type} onChange={set("platform_type")}>
            {PLATFORM_TYPES.map((t) => (
              <option key={t.key} value={t.key}>{t.label}</option>
            ))}
          </select>
        </div>
        <div className="col-md-4 mb-3">
          <label className="form-label">Sector</label>
          <select className="form-select" value={form.sector} onChange={set("sector")}>
            <option value="private">Private sector</option>
            <option value="public">Government / public sector</option>
          </select>
        </div>
        <div className="col-md-4 mb-3">
          <label className="form-label">Coverage</label>
          <select className="form-select" value={form.coverage} onChange={set("coverage")}>
            <option value="local">Local (Namibia)</option>
            <option value="international">International</option>
          </select>
        </div>
      </div>
      <div className="row">
        <div className="col-md-4 mb-3">
          <label className="form-label">Organisation</label>
          <input className="form-control" value={form.organization_name} onChange={set("organization_name")} />
        </div>
        <div className="col-md-4 mb-3">
          <label className="form-label">Geographic coverage</label>
          <input className="form-control" value={form.geographic_coverage} onChange={set("geographic_coverage")} />
        </div>
        <div className="col-md-4 mb-3">
          <label className="form-label">Application method</label>
          <input className="form-control" value={form.application_method} onChange={set("application_method")} />
        </div>
      </div>

      <div className="mb-3">
        <div className="form-label">Industries</div>
        <div className="d-flex flex-wrap gap-3">
          {categories.map((c) => (
            <label key={c.id} className="form-check-label d-flex align-items-center gap-2">
              <input
                type="checkbox"
                className="form-check-input mt-0"
                checked={form.category_ids.includes(c.id)}
                onChange={() => toggleCategory(c.id)}
              />
              {c.name}
            </label>
          ))}
        </div>
      </div>

      <div className="d-flex flex-wrap gap-4 mb-3">
        <label className="d-flex align-items-center gap-2">
          <input type="checkbox" className="form-check-input mt-0" checked={form.registration_required} onChange={set("registration_required")} />
          Registration required
        </label>
        <label className="d-flex align-items-center gap-2">
          <input type="checkbox" className="form-check-input mt-0" checked={form.cv_upload_supported} onChange={set("cv_upload_supported")} />
          CV uploads supported
        </label>
        {admin && (
          <label className="d-flex align-items-center gap-2">
            <input type="checkbox" className="form-check-input mt-0" checked={form.is_active} onChange={set("is_active")} />
            Visible in public directory
          </label>
        )}
      </div>

      {!admin && (
        <div className="mb-3">
          <label className="form-label">Note for the reviewer (optional)</label>
          <textarea className="form-control" rows={2} maxLength={500} value={form.notes} onChange={set("notes")} />
        </div>
      )}

      <div className="d-flex gap-2">
        <button className="btn btn-njh" type="submit" disabled={busy}>
          {busy ? "Saving…" : submitLabel || "Save"}
        </button>
        {onCancel && (
          <button className="btn btn-outline-secondary" type="button" onClick={onCancel}>
            Cancel
          </button>
        )}
      </div>
    </form>
  );
}
