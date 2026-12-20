import { useState } from "react";
import { useNavigate, useSearchParams, Navigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";
import { errorText } from "../api.js";
import GoogleButton from "../components/GoogleButton.jsx";

const HOME = { admin: "/admin", platform_owner: "/my-platforms", job_seeker: "/" };

function RolePicker({ role, setRole }) {
  return (
    <>
      <p className="label">I am registering as</p>
      <div className="cols">
        <button type="button" className={`role ${role === "job_seeker" ? "on" : ""}`} onClick={() => setRole("job_seeker")}><b>Job seeker</b><span>Rate &amp; review sites</span></button>
        <button type="button" className={`role ${role === "platform_owner" ? "on" : ""}`} onClick={() => setRole("platform_owner")}><b>Platform owner</b><span>Add &amp; manage listings</span></button>
      </div>
    </>
  );
}

export default function Auth() {
  const { user, notice, login, register, loginWithGoogle } = useAuth();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const mode = params.get("mode") === "register" ? "register" : "login";
  const [role, setRole] = useState("job_seeker");
  const [pendingGoogle, setPendingGoogle] = useState(null); // Google token waiting for the user to pick a role
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  if (user) return <Navigate to={HOME[user.role]} replace />;
  const finish = (u) => navigate(HOME[u.role], { replace: true });
  // Fields start read-only and unlock on focus. This stops browsers from silently auto-filling saved logins.
  const unlock = (e) => { e.target.readOnly = false; };

  const submit = async (e) => {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.currentTarget));
    setErr("");
    if (mode === "register" && f.password !== f.confirmPassword) return setErr("Passwords don’t match.");
    setBusy(true);
    try {
      finish(mode === "login" ? await login(f.email, f.password) : await register({ ...f, role }));
    } catch (ex) {
      setErr(errorText(ex));
    } finally {
      setBusy(false);
    }
  };

  const google = async (credential) => {
    setErr("");
    try {
      finish(await loginWithGoogle(credential, mode === "register" ? role : undefined));
    } catch (ex) {
      if (ex?.response?.data?.needsRole) { setPendingGoogle(credential); setParams({ mode: "register" }); }
      else setErr(errorText(ex));
    }
  };

  const finishGoogleSignup = async () => {
    setErr("");
    try { finish(await loginWithGoogle(pendingGoogle, role)); }
    catch (ex) { setErr(errorText(ex)); setPendingGoogle(null); }
  };

  if (pendingGoogle) {
    return (
      <div className="box auth">
        <h2>One last step</h2>
        <p className="muted">Choose how you will use the directory. You can’t change this later without contacting an administrator.</p>
        <RolePicker role={role} setRole={setRole} />
        <button className="btn primary wide" onClick={finishGoogleSignup}>Create account</button>
        {err && <p className="err">{err}</p>}
      </div>
    );
  }

  return (
    <form className="box auth" onSubmit={submit} autoComplete="off">
      {notice && <p className="msg small">{notice}</p>}
      <h2>{mode === "login" ? "Welcome back" : "Create your account"}</h2>
      <p className="muted">{mode === "login" ? "Log in to rate recruitment platforms or manage your listings." : "Register as a job seeker to review platforms, or as a platform owner to list yours."}</p>
      <div className="cols">
        <button type="button" className={`btn ${mode === "login" ? "primary" : ""}`} onClick={() => setParams({ mode: "login" })}>Log in</button>
        <button type="button" className={`btn ${mode === "register" ? "primary" : ""}`} onClick={() => setParams({ mode: "register" })}>Register</button>
      </div>

      {mode === "register" && <RolePicker role={role} setRole={setRole} />}
      <div style={{ marginTop: 14 }}><GoogleButton onCredential={google} /></div>
      <div className="or"><span>or with email</span></div>

      {mode === "register" && <label>Display name<input name="name" required maxLength={80} placeholder="e.g. NamJobs" /></label>}
      <label>Email address<input name="email" type="email" required autoComplete="off" readOnly onFocus={unlock} /></label>
      <label>Password<input name="password" type="password" required minLength={mode === "register" ? 8 : 1} autoComplete="new-password" readOnly onFocus={unlock} placeholder={mode === "register" ? "At least 8 characters" : ""} /></label>
      {mode === "register" && <label>Confirm password<input name="confirmPassword" type="password" required minLength={8} autoComplete="new-password" /></label>}
      <button className="btn primary wide" disabled={busy}>{busy ? "Please wait…" : mode === "login" ? "Log in" : "Create account"}</button>
      {err && <p className="err">{err}</p>}
    </form>
  );
}
