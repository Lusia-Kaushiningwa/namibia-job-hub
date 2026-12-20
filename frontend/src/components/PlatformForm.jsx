import { useEffect, useState } from "react";
import api, { errorText } from "../api.js";

// Used by platform owners (submit for approval) and admins (publish immediately).
export default function PlatformForm({ isAdmin, onDone }) {
  const [cats, setCats] = useState([]);
  const [msg, setMsg] = useState({ type: "", text: "" });
  const [busy, setBusy] = useState(false);

  useEffect(() => { api.get("/categories").then((r) => setCats(r.data)); }, []);

  const submit = async (e) => {
    e.preventDefault();
    const form = e.currentTarget;
    setBusy(true);
    setMsg({ type: "", text: "" });
    try {
      await api.post("/platforms", new FormData(form));
      form.reset();
      setMsg({ type: "ok", text: isAdmin ? "Platform published." : "Submitted. An administrator will review it soon." });
      onDone?.();
    } catch (err) {
      setMsg({ type: "err", text: errorText(err) });
    } finally {
      setBusy(false);
    }
  };

  return (
    <form className="box" onSubmit={submit}>
      <h3>{isAdmin ? "Add a platform" : "Submit a platform"}</h3>
      <p className="muted small">{isAdmin ? "Platforms you add are published immediately." : "New platforms are reviewed by an administrator before they appear."}</p>
      <div className="cols">
        <label>Platform name<input name="name" required maxLength={100} /></label>
        <label>Website<input name="url" type="url" required placeholder="https://" /></label>
        <label>Category
          <select name="categoryId" required>
            {[["jobs", "Job platforms"], ["tenders", "Tender platforms"]].map(([hub, label]) => (
              <optgroup key={hub} label={label}>
                {cats.filter((c) => c.hub === hub).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </optgroup>
            ))}
          </select>
        </label>
        <label>Coverage<input name="coverage" defaultValue="Nationwide" maxLength={80} /></label>
      </div>
      <label>Tags (comma-separated, up to 5)<input name="tags" maxLength={200} placeholder="e.g. Banking, Finance, Customer Service" /></label>
      <label>Description<textarea name="description" required maxLength={500} /></label>
      <label>Logo (PNG, JPG or WebP, up to 2 MB)<input name="logo" type="file" accept="image/png,image/jpeg,image/webp" /></label>
      <button className="btn primary" disabled={busy}>{busy ? "Saving…" : isAdmin ? "Publish" : "Submit for approval"}</button>
      {msg.text && <p className={msg.type === "ok" ? "ok" : "err"}>{msg.text}</p>}
    </form>
  );
}
