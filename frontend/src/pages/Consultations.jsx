import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api.js";
import { useAuth } from "../auth.jsx";
import { TopBar } from "../components/ui.jsx";

export default function Consultations() {
  const { user } = useAuth();
  const [list, setList] = useState(null);
  useEffect(() => { api("/api/bookings").then(setList).catch(() => setList([])); }, []);
  return (
    <div className="phone">
      <TopBar title="My consultations" />
      <div className="pad col">
        {list === null && <p className="mut">Loading…</p>}
        {list && list.length === 0 && <p className="mut">No consultations yet.</p>}
        {list && list.map((b) => (
          <Link key={b.id} to={`/chat/${b.id}`} className="card link">
            <b>{user.role === "lawyer" ? b.user.name : b.lawyer.name}</b>
            <p className="mut">{b.mode === "call" ? "Call" : "Chat"} · {b.is_free ? "Free" : `₹${b.amount}`} · {b.status === "active" ? "Active" : "Ended"}</p>
          </Link>
        ))}
      </div>
    </div>
  );
}
