import { useEffect, useRef } from "react";

const CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID;
let scriptPromise;

// Load Google's sign-in script once.
const loadScript = () =>
  (scriptPromise ||= new Promise((resolve, reject) => {
    if (window.google?.accounts?.id) return resolve();
    const s = document.createElement("script");
    s.src = "https://accounts.google.com/gsi/client";
    s.async = true;
    s.onload = resolve;
    s.onerror = reject;
    document.head.appendChild(s);
  }));

// Renders Google's official button. Calls onCredential(idToken) after a successful sign-in.
export default function GoogleButton({ onCredential }) {
  const box = useRef(null);
  const latest = useRef(onCredential);
  latest.current = onCredential;

  useEffect(() => {
    if (!CLIENT_ID) return;
    let cancelled = false;
    loadScript().then(() => {
      if (cancelled || !box.current) return;
      window.google.accounts.id.initialize({ client_id: CLIENT_ID, auto_select: false, callback: (r) => latest.current(r.credential) });
      window.google.accounts.id.disableAutoSelect();
      window.google.accounts.id.renderButton(box.current, {
        theme: "outline", size: "large", shape: "pill", text: "continue_with",
        width: Math.min(box.current.offsetWidth || 400, 400),
      });
    }).catch(() => {});
    return () => { cancelled = true; };
  }, []);

  if (!CLIENT_ID) return <p className="muted small">Google sign-in isn’t configured yet.</p>;
  return <div ref={box} className="gbtn" />;
}
