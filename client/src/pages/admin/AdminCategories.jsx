import { useState } from "react";
import ErrorAlert from "../../components/ErrorAlert.jsx";
import { useApi } from "../../hooks/useApi.js";
import { api } from "../../lib/api.js";

export default function AdminCategories() {
  const { data, error, reload } = useApi("/categories");
  const [name, setName] = useState("");
  const [actionError, setActionError] = useState(null);

  const run = async (fn) => {
    setActionError(null);
    try {
      await fn();
      reload();
    } catch (e) {
      setActionError(e);
    }
  };

  const add = (e) => {
    e.preventDefault();
    run(async () => {
      await api.post("/admin/categories", { name, is_general: false });
      setName("");
    });
  };
  const rename = (c) => {
    const next = window.prompt("New name:", c.name);
    if (next && next !== c.name)
      run(() => api.put(`/admin/categories/${c.id}`, { name: next, description: c.description, is_general: c.is_general }));
  };
  const remove = (c) => {
    if (window.confirm(`Delete "${c.name}"? Websites keep existing but lose this category.`))
      run(() => api.del(`/admin/categories/${c.id}`));
  };

  return (
    <>
      <h2 className="h5 mb-3">Categories</h2>
      <ErrorAlert error={error || actionError} />
      <form className="d-flex gap-2 mb-3" onSubmit={add} style={{ maxWidth: 480 }}>
        <input className="form-control" placeholder="New industry or category" required minLength={2} value={name} onChange={(e) => setName(e.target.value)} />
        <button className="btn btn-njh">Add</button>
      </form>
      <div className="table-responsive njh-table">
        <table className="table align-middle mb-0">
          <thead><tr><th>Name</th><th>Websites</th><th>In filter</th><th></th></tr></thead>
          <tbody>
            {data?.categories.map((c) => (
              <tr key={c.id}>
                <td>{c.name}</td>
                <td>{c.website_count}</td>
                <td>{c.is_general ? "No (general)" : "Yes"}</td>
                <td className="text-end text-nowrap">
                  <button className="btn btn-sm btn-outline-secondary me-1" onClick={() => rename(c)}>Rename</button>
                  <button className="btn btn-sm btn-outline-danger" onClick={() => remove(c)}>Delete</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
