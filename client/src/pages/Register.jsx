import { useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import ErrorAlert from "../components/ErrorAlert.jsx";
import { useAuth } from "../context/AuthContext.jsx";

export default function Register() {
  const { user, register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: "", email: "", password: "", confirm: "" });
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);

  if (user) return <Navigate to="/dashboard" replace />;
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    if (form.password !== form.confirm) {
      setError(new Error("Passwords do not match."));
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await register(form.name, form.email, form.password);
      navigate("/dashboard", { replace: true });
    } catch (err) {
      setError(err);
      setBusy(false);
    }
  };

  return (
    <section className="py-5">
      <div className="container njh-auth">
        <h1 className="njh-h2">Create your account</h1>
        <p className="text-muted">Free. Get personal “NEW” vacancy badges and suggest platforms.</p>
        <ErrorAlert error={error} />
        <form onSubmit={submit}>
          <div className="mb-3">
            <label className="form-label">Full name</label>
            <input className="form-control" autoComplete="name" required value={form.name} onChange={set("name")} />
          </div>
          <div className="mb-3">
            <label className="form-label">Email</label>
            <input type="email" className="form-control" autoComplete="email" required value={form.email} onChange={set("email")} />
          </div>
          <div className="mb-3">
            <label className="form-label">Password (at least 8 characters)</label>
            <input type="password" className="form-control" autoComplete="new-password" minLength={8} required value={form.password} onChange={set("password")} />
          </div>
          <div className="mb-3">
            <label className="form-label">Confirm password</label>
            <input type="password" className="form-control" autoComplete="new-password" required value={form.confirm} onChange={set("confirm")} />
          </div>
          <button className="btn btn-njh w-100" disabled={busy}>{busy ? "Creating…" : "Register"}</button>
        </form>
        <p className="mt-3 small">
          Already registered? <Link to="/login" className="njh-link">Log in</Link>
        </p>
      </div>
    </section>
  );
}
