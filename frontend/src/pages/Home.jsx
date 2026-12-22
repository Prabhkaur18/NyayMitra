import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { api } from "../api.js";
import { useAuth } from "../auth.jsx";
import { Brand, DishaButton, LawyerCard } from "../components/ui.jsx";

const CATEGORIES = ["Family", "Property", "Criminal", "Consumer", "Cyber", "Employment"];

export default function Home() {
  const nav = useNavigate();
  const { user, logout } = useAuth();
  const [q, setQ] = useState("");
  const [online, setOnline] = useState(null);

  useEffect(() => {
    const load = () => api("/api/lawyers?online=true&limit=4");
    // The free-tier backend can be asleep on the first request, so try once more.
    load().catch(() => new Promise((r) => setTimeout(r, 2500)).then(load)).then(setOnline).catch(() => setOnline([]));
  }, []);

  function search(e) {
    e.preventDefault();
    nav(`/lawyers?q=${encodeURIComponent(q)}`);
  }

  return (
    <div className="phone">
      <div className="top">
        <div className="bar">
          <div className="grow"><Brand /></div>
          <Link className="toplink" to={user.role === "lawyer" ? "/dashboard" : "/consultations"}>
            {user.role === "lawyer" ? "Dashboard" : "My chats"}
          </Link>
          <button className="toplink" onClick={() => { logout(); nav("/"); }}>Log out</button>
        </div>
        <form onSubmit={search} style={{ marginTop: 18 }}>
          <input className="in" aria-label="Search lawyers or a legal problem" placeholder="Search a lawyer or a legal problem" value={q} onChange={(e) => setQ(e.target.value)} />
        </form>
      </div>
      <div className="pad col">
        <div className="banner">
          <h2>Your first chat is free</h2>
          <p>Talk to a verified lawyer in minutes.</p>
          <Link className="btn navy" to="/lawyers">Talk to a lawyer</Link>
        </div>
        <h2>Online now</h2>
        {online === null && <p className="mut">Loading lawyers…</p>}
        {online && online.length === 0 && <p className="mut">No lawyers are online right now.</p>}
        <div className="list">{(online || []).map((l) => <LawyerCard key={l.id} l={l} user={user} />)}</div>
        <h2>Categories</h2>
        <div className="chips">
          {CATEGORIES.map((c) => <Link key={c} className="chip" to={`/lawyers?category=${c}`}>{c}</Link>)}
        </div>
      </div>
      <DishaButton />
    </div>
  );
}
