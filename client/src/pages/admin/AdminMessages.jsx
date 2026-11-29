import { useState } from "react";
import ErrorAlert from "../../components/ErrorAlert.jsx";
import { useApi } from "../../hooks/useApi.js";
import { api } from "../../lib/api.js";
import { fmtDateTime } from "../../lib/constants.js";

export default function AdminMessages() {
  const { data, error, reload } = useApi("/admin/messages");
  const [actionError, setActionError] = useState(null);

  const markRead = async (m) => {
    try {
      await api.patch(`/admin/messages/${m.id}/read`);
      reload();
    } catch (e) {
      setActionError(e);
    }
  };

  return (
    <>
      <h2 className="h5 mb-3">Contact messages</h2>
      <ErrorAlert error={error || actionError} />
      {data?.messages.length === 0 && <p className="text-muted">No messages yet.</p>}
      <div className="d-grid gap-3">
        {data?.messages.map((m) => (
          <div className="njh-panel" key={m.id}>
            <div className="d-flex justify-content-between flex-wrap gap-2">
              <div>
                <strong>{m.name}</strong>{" "}
                <a href={`mailto:${m.email}`} className="njh-link small">{m.email}</a>
              </div>
              <div className="small text-muted">
                {fmtDateTime(m.created_at)} {!m.is_read && <span className="badge text-bg-warning ms-1">new</span>}
              </div>
            </div>
            <p className="my-2" style={{ whiteSpace: "pre-wrap" }}>{m.message}</p>
            {!m.is_read && <button className="btn btn-sm btn-outline-secondary" onClick={() => markRead(m)}>Mark as read</button>}
          </div>
        ))}
      </div>
    </>
  );
}
