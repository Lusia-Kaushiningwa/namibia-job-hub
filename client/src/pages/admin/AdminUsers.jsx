import { useState } from "react";
import ErrorAlert from "../../components/ErrorAlert.jsx";
import { useAuth } from "../../context/AuthContext.jsx";
import { useApi } from "../../hooks/useApi.js";
import { api } from "../../lib/api.js";
import { fmtDate } from "../../lib/constants.js";

export default function AdminUsers() {
  const { user: me } = useAuth();
  const { data, error, reload } = useApi("/admin/users");
  const [actionError, setActionError] = useState(null);

  const update = async (u, patch, confirmText) => {
    if (confirmText && !window.confirm(confirmText)) return;
    setActionError(null);
    try {
      await api.patch(`/admin/users/${u.id}`, patch);
      reload();
    } catch (e) {
      setActionError(e);
    }
  };

  return (
    <>
      <h2 className="h5 mb-1">User accounts</h2>
      <p className="text-muted small">
        Promote a trusted user to administrator or deactivate an account. You cannot change your own account here.
      </p>
      <ErrorAlert error={error || actionError} />
      <div className="table-responsive njh-table">
        <table className="table align-middle mb-0">
          <thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Joined</th><th>Submissions</th><th>Status</th><th></th></tr></thead>
          <tbody>
            {data?.users.map((u) => (
              <tr key={u.id} className={u.is_active ? "" : "text-muted"}>
                <td>{u.name}</td>
                <td className="small">{u.email}</td>
                <td><span className={`badge ${u.role === "admin" ? "text-bg-dark" : "text-bg-light"}`}>{u.role}</span></td>
                <td className="small">{fmtDate(u.created_at)}</td>
                <td>{u.submissions}</td>
                <td>{u.is_active ? "Active" : "Deactivated"}</td>
                <td className="text-end text-nowrap">
                  {u.id !== me.id && (
                    <>
                      <button
                        className="btn btn-sm btn-outline-secondary me-1"
                        onClick={() =>
                          update(
                            u,
                            { role: u.role === "admin" ? "user" : "admin" },
                            u.role === "admin" ? `Remove administrator rights from ${u.name}?` : `Give ${u.name} full administrator access?`
                          )
                        }
                      >
                        {u.role === "admin" ? "Make user" : "Make admin"}
                      </button>
                      <button className="btn btn-sm btn-outline-danger" onClick={() => update(u, { is_active: !u.is_active })}>
                        {u.is_active ? "Deactivate" : "Reactivate"}
                      </button>
                    </>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
