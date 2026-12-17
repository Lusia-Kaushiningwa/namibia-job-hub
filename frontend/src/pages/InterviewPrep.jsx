import { useState } from "react";
import api, { errorText } from "../api.js";

// Minimal, safe formatting: escape-free because React escapes text; we only split lines and bold **text**.
function Rich({ text }) {
  return text.split("\n").map((line, i) => (
    <p key={i} style={{ margin: "4px 0" }}>
      {line.split(/(\*\*.+?\*\*)/g).map((s, j) => (s.startsWith("**") && s.endsWith("**") ? <b key={j}>{s.slice(2, -2)}</b> : s))}
    </p>
  ));
}

export default function InterviewPrep() {
  const [setup, setSetup] = useState(null);
  const [mode, setMode] = useState("");
  const [history, setHistory] = useState([]); // mock: [{role:"assistant"|"user", content}]
  const [pack, setPack] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  const call = async (body) => {
    setBusy(true); setErr("");
    try { return (await api.post("/interview", body)).data.text; }
    catch (e) { setErr(errorText(e)); return null; }
    finally { setBusy(false); }
  };

  const start = async (e) => {
    e.preventDefault();
    const submitter = e.nativeEvent.submitter?.value || "pack";
    const f = Object.fromEntries(new FormData(e.currentTarget));
    const s = { jobTitle: f.jobTitle, level: f.level, description: f.description };
    setSetup(s); setMode(submitter); setPack(""); setHistory([]);
    const text = await call({ mode: submitter, ...s });
    if (text) submitter === "pack" ? setPack(text) : setHistory([{ role: "assistant", content: text }]);
  };

  const answer = async (e) => {
    e.preventDefault();
    const form = e.currentTarget;
    const content = new FormData(form).get("answer").trim();
    if (!content) return;
    const next = [...history, { role: "user", content }];
    setHistory(next); form.reset();
    const text = await call({ mode: "mock", ...setup, history: next });
    if (text) setHistory([...next, { role: "assistant", content: text }]);
    else setHistory(history); // roll back so the answer can be re-sent
  };

  return (
    <>
      <h2>Interview preparation AI</h2>
      <p className="muted">Get a tailored prep pack, or practise a mock interview and receive feedback on each answer.</p>
      <form className="box" onSubmit={start}>
        <div className="cols">
          <label>Job title<input name="jobTitle" required maxLength={80} placeholder="e.g. Accountant, Mining Engineer" /></label>
          <label>Experience level
            <select name="level"><option>Entry level / graduate</option><option>Mid-level</option><option>Senior / management</option></select>
          </label>
        </div>
        <label>Job description or notes (optional)<textarea name="description" maxLength={1500} /></label>
        <div className="cols">
          <button className="btn primary" value="pack" disabled={busy}>Generate prep pack</button>
          <button className="btn" value="mock" disabled={busy}>Start mock interview</button>
        </div>
      </form>

      {busy && <p className="muted">Thinking…</p>}
      {err && <p className="err">{err}</p>}
      {pack && <div className="box"><b>Interview coach</b><Rich text={pack} /></div>}
      {history.map((m, i) => (
        <div className="box" key={i}><b>{m.role === "user" ? "You" : "Interviewer"}</b><Rich text={m.content} /></div>
      ))}
      {mode === "mock" && history.length > 0 && history[history.length - 1].role === "assistant" && !busy && (
        <form className="box" onSubmit={answer}>
          <label>Your answer<textarea name="answer" required maxLength={1500} placeholder="Answer as you would in the interview…" /></label>
          <button className="btn primary">Send answer</button>
        </form>
      )}
    </>
  );
}
