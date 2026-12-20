import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../api.js";
import PlatformForm from "../components/PlatformForm.jsx";

export default function MyPlatforms() {
  const [list, setList] = useState([]);
  const load = useCallback(() => api.get("/platforms/mine").then((r) => setList(r.data)), []);
  useEffect(() => { load(); }, [load]);

  return (
    <>
      <h2>My platforms</h2>
      <PlatformForm onDone={load} />
      <h3>My submissions</h3>
      {list.length === 0 && <p className="muted">Nothing submitted yet.</p>}
      {list.map((p) => (
        <div className="box row" key={p.id}>
          <div>
            <b>{p.name}</b> <span className={`pill ${p.status}`}>{p.status}</span>
            {p.status === "rejected" && p.rejection_reason && <p className="small err">Reason: {p.rejection_reason}</p>}
          </div>
          {p.status === "approved" && <Link className="btn" to={`/platforms/${p.id}`}>Manage reviews &amp; vacancies</Link>}
        </div>
      ))}
    </>
  );
}
