import { useState } from "react";
import ErrorAlert from "../components/ErrorAlert.jsx";
import { api } from "../lib/api.js";

export default function Contact() {
  const [form, setForm] = useState({ name: "", email: "", message: "" });
  const [error, setError] = useState(null);
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await api.post("/contact", form);
      setSent(true);
      setForm({ name: "", email: "", message: "" });
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="py-5">
      <div className="container" style={{ maxWidth: 640 }}>
        <p className="njh-eyebrow text-njh">GET IN TOUCH</p>
        <h1 className="njh-h2">Contact us</h1>
        <p className="text-muted mb-4">Questions, feedback or a platform to suggest? Send us a message.</p>
        {sent && <div className="alert alert-success">Thank you! Your message has been sent.</div>}
        <ErrorAlert error={error} />
        <form onSubmit={submit}>
          <div className="mb-3">
            <label className="form-label">Your name</label>
            <input className="form-control" required value={form.name} onChange={set("name")} />
          </div>
          <div className="mb-3">
            <label className="form-label">Email</label>
            <input type="email" className="form-control" required value={form.email} onChange={set("email")} />
          </div>
          <div className="mb-3">
            <label className="form-label">Message</label>
            <textarea className="form-control" rows={5} required minLength={10} value={form.message} onChange={set("message")} />
          </div>
          <button className="btn btn-njh" disabled={busy}>{busy ? "Sending…" : "Send message"}</button>
        </form>
      </div>
    </section>
  );
}
