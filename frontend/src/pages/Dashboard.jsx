import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { api } from "../api.js";
import { useAuth } from "../auth.jsx";
import { TopBar } from "../components/ui.jsx";

const list = (s) => s.split(",").map((x) => x.trim()).filter(Boolean);

export default function Dashboard() {
  const { user, logout } = useAuth();
  const nav = useNavigate();
  const [f, setF] = useState(null);
  const [msg, setMsg] = useState("");
  const [pending, setPending] = useState(false);

  useEffect(() => {
    if (user.role !== "lawyer") return;
    api(`/api/lawyers/${user.lawyer_id}`)
      .then((l) => setF({ bio: l.bio, fee: l.fee, city: l.city || "", is_online: l.is_online, langs: l.languages.join(", "), areas: l.practice_areas.join(", ") }))
      .catch(() => setPending(true));
  }, [user]);

  if (user.role !== "lawyer") return <div className="phone"><TopBar title="Dashboard" /><p className="pad mut">This page is for lawyers.</p></div>;

  async function save(e) {
    e.preventDefault();
    setMsg("");
    try {
      await api("/api/lawyers/me", { method: "PUT", body: { bio: f.bio, fee: Number(f.fee) || 0, city: f.city, is_online: f.is_online, languages: list(f.langs), practice_areas: list(f.areas) } });
      setMsg("Saved.");
    } catch (ex) { setMsg(ex.message); }
  }
  const set = (k) => (e) => setF({ ...f, [k]: e.target.type === "checkbox" ? e.target.checked : e.target.value });

  return (
    <div className="phone">
      <TopBar title="Lawyer dashboard" back={false} right={<button className="toplink" onClick={() => { logout(); nav("/login"); }}>Log out</button>} />
      <div className="pad col">
        <Link className="btn outline" to="/consultations">View consultations</Link>
        {pending && <p className="mut">Your profile is waiting for verification. It will appear in listings once approved.</p>}
        {f && (
          <form className="col" onSubmit={save}>
            <label className="row"><input type="checkbox" checked={f.is_online} onChange={set("is_online")} /> I am online and taking chats</label>
            <label>Fee per session (₹)<input className="in" type="number" min="0" value={f.fee} onChange={set("fee")} /></label>
            <label>City<input className="in" value={f.city} onChange={set("city")} /></label>
            <label>Practice areas (comma separated)<input className="in" value={f.areas} onChange={set("areas")} /></label>
            <label>Languages (comma separated)<input className="in" value={f.langs} onChange={set("langs")} /></label>
            <label>About you<textarea className="in" rows="4" value={f.bio} onChange={set("bio")} maxLength={2000} /></label>
            <button className="btn">Save profile</button>
            {msg && <p className="mut" role="status">{msg}</p>}
          </form>
        )}
      </div>
    </div>
  );
}
