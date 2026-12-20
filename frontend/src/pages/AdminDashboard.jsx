import { useCallback, useEffect, useState } from "react";
import api, { errorText } from "../api.js";
import PlatformForm from "../components/PlatformForm.jsx";

const TABS = ["pending", "approved", "rejected", "add"];

export default function AdminDashboard() {
  const [tab, setTab] = useState("pending");
  const [list, setList] = useState([]);
  const [err, setErr] = useState("");

  const load = useCallback(() => {
    if (tab === "add") return;
    api.get("/admin/platforms", { params: { status: tab } }).then((r) => setList(r.data)).catch((e) => setErr(errorText(e)));
  }, [tab]);
  useEffect(() => { load(); }, [load]);

  const act = async (fn) => {
    setErr("");
    try { await fn(); load(); } catch (e) { setErr(errorText(e)); }
  };
  const reject = (id) => {
    const reason = window.prompt("Reason for rejection (shown to the owner, optional):", "");
    if (reason !== null) act(() => api.put(`/admin/platforms/${id}/reject`, { reason }));
  };
  const remove = (id) => window.confirm("Remove this platform permanently?") && act(() => api.delete(`/admin/platforms/${id}`));

  return (
    <>
      <div className="tabs">
        {TABS.map((t) => <button key={t} className={`btn ${tab === t ? "primary" : ""}`} onClick={() => setTab(t)}>{t === "add" ? "Add platform" : t[0].toUpperCase() + t.slice(1)}</button>)}
      </div>
      {err && <p className="err">{err}</p>}
      {tab === "add" ? <PlatformForm isAdmin onDone={() => {}} /> : (
        <>
          {list.length === 0 && <p className="muted">Nothing here.</p>}
          {list.map((p) => (
            <div className="box" key={p.id}>
              <div className="row"><b>{p.name}</b><span className="tag">{p.hub === "tenders" ? "Tenders" : "Jobs"}: {p.category}</span></div>
              <p className="small">{p.description}</p>
              <p className="small muted"><a href={p.url} target="_blank" rel="noopener noreferrer">{p.url}</a> · submitted by {p.owner_name || "unknown"} ({p.owner_email || "no email"})</p>
              <div className="cols">
                {p.status !== "approved" && <button className="btn primary" onClick={() => act(() => api.put(`/admin/platforms/${p.id}/approve`))}>Approve</button>}
                {p.status === "pending" && <button className="btn" onClick={() => reject(p.id)}>Reject</button>}
                <button className="btn" onClick={() => remove(p.id)}>Remove</button>
              </div>
            </div>
          ))}
        </>
      )}
    </>
  );
}
