import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { api } from "../api.js";
import { useAuth } from "../auth.jsx";
import { Brand } from "../components/ui.jsx";
import { useDemo } from "./Landing.jsx";

const list = (s) => s.split(",").map((x) => x.trim()).filter(Boolean);

export default function Signup() {
  const nav = useNavigate();
  const { login } = useAuth();
  const [params] = useSearchParams();
  const demo = useDemo();
  const [role, setRole] = useState(params.get("role") === "lawyer" ? "lawyer" : "user");
  const [f, setF] = useState({ name: "", email: "", phone: "", password: "", bar: "", areas: "", langs: "", city: "" });
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  async function submit(e) {
    e.preventDefault();
    setErr("");
    setBusy(true);
    try {
      const body = { name: f.name, email: f.email, password: f.password, phone: f.phone || null, role };
      if (role === "lawyer") Object.assign(body, { bar_council_no: f.bar, practice_areas: list(f.areas), languages: list(f.langs), city: f.city || null });
      const res = await api("/api/auth/register", { method: "POST", body });
      login(res.token, res.user);
      nav(role === "lawyer" ? "/dashboard" : "/home", { replace: true });
    } catch (ex) {
      setErr(ex.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="phone">
      <div className="top">
        <Brand />
        <div className="seg">
          <button type="button" className={role === "user" ? "on" : ""} onClick={() => setRole("user")}>I need a lawyer</button>
          <button type="button" className={role === "lawyer" ? "on" : ""} onClick={() => setRole("lawyer")}>I am a lawyer</button>
        </div>
      </div>
      <form className="pad col" onSubmit={submit}>
        <h1>{role === "user" ? "Create your account" : "Apply as a lawyer"}</h1>
        <label>Full name<input className="in" value={f.name} onChange={set("name")} required minLength={2} /></label>
        <label>Email<input className="in" type="email" value={f.email} onChange={set("email")} required /></label>
        {role === "user" && <label>Mobile number (optional)<input className="in" value={f.phone} onChange={set("phone")} inputMode="tel" /></label>}
        <label>Password (8 or more characters)<input className="in" type="password" value={f.password} onChange={set("password")} required minLength={8} maxLength={72} /></label>
        {role === "lawyer" && (
          <>
            <label>Bar Council enrollment number<input className="in" value={f.bar} onChange={set("bar")} required /></label>
            <label>Practice areas (comma separated)<input className="in" value={f.areas} onChange={set("areas")} placeholder="Property, Rental" /></label>
            <label>Languages (comma separated)<input className="in" value={f.langs} onChange={set("langs")} placeholder="Hindi, English" /></label>
            <label>City<input className="in" value={f.city} onChange={set("city")} /></label>
          </>
        )}
        {err && <p className="err" role="alert">{err}</p>}
        <button className="btn" disabled={busy}>{busy ? "Please wait…" : role === "user" ? "Create account" : "Apply as a lawyer"}</button>
        <p className="mut center">{role === "user" ? "Your first chat with a lawyer is free." : "We verify every lawyer before their profile goes live."}</p>
        <p className="mut center">Already have an account? <Link to="/login">Log in</Link></p>
        {role === "user" && <button type="button" className="linkbtn" onClick={() => demo.start()} disabled={demo.busy}>{demo.busy ? "Starting the demo…" : "Just looking? Try the demo without signing up"}</button>}
        {demo.err && <p className="err center">{demo.err}</p>}
      </form>
    </div>
  );
}
