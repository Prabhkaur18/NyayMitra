import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { api } from "../api.js";
import { useAuth } from "../auth.jsx";
import { Brand } from "../components/ui.jsx";
import { useDemo } from "./Landing.jsx";

export default function Login() {
  const nav = useNavigate();
  const { login } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const demo = useDemo();

  async function submit(e) {
    e.preventDefault();
    setErr("");
    setBusy(true);
    try {
      const res = await api("/api/auth/login", { method: "POST", body: { email, password } });
      login(res.token, res.user);
      nav(res.user.role === "lawyer" ? "/dashboard" : "/home", { replace: true });
    } catch (ex) {
      setErr(ex.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="phone">
      <div className="top"><Brand /></div>
      <form className="pad col" onSubmit={submit}>
        <h1>Welcome back</h1>
        <label>Email<input className="in" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required /></label>
        <label>Password<input className="in" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required /></label>
        {err && <p className="err" role="alert">{err}</p>}
        <button className="btn" disabled={busy}>{busy ? "Please wait…" : "Log in"}</button>
        <p className="mut center">New here? <Link to="/signup">Create an account</Link></p>
        <button type="button" className="linkbtn" onClick={() => demo.start()} disabled={demo.busy}>{demo.busy ? "Starting the demo…" : "Just looking? Try the demo without signing up"}</button>
        {demo.err && <p className="err center">{demo.err}</p>}
      </form>
    </div>
  );
}
