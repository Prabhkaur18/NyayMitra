import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { api } from "../api.js";
import { useAuth } from "../auth.jsx";
import { Avatar, TopBar } from "../components/ui.jsx";

export default function LawyerProfile() {
  const { id } = useParams();
  const { user } = useAuth();
  const [l, setL] = useState(null);
  const [err, setErr] = useState("");
  useEffect(() => { api(`/api/lawyers/${id}`).then(setL).catch((e) => setErr(e.message)); }, [id]);

  if (err) return <div className="phone"><TopBar title="Lawyer" /><p className="pad err">{err}</p></div>;
  if (!l) return <div className="phone"><TopBar title="Lawyer" /><p className="pad mut">Loading…</p></div>;
  const canBook = user.role === "user";
  return (
    <div className="phone">
      <TopBar title="Lawyer profile" />
      <div className="top center" style={{ paddingTop: 0 }}>
        <div style={{ display: "flex", justifyContent: "center" }}><Avatar name={l.name} size={76} /></div>
        <h1 style={{ marginTop: 12 }}>{l.name}</h1>
        <p className="soft">{l.category}{l.city ? ` · ${l.city}` : ""}</p>
        {l.is_sample && <p className="tag light">Sample profile</p>}
      </div>
      <div className="pad col grow">
        <div><h2>About</h2><p className="mut">{l.bio || "No bio added yet."}</p></div>
        <div><h2>Practice areas</h2><div className="chips">{l.practice_areas.map((a) => <span key={a} className="chip">{a}</span>)}</div></div>
        <div><h2>Languages</h2><p className="mut">{l.languages.join(", ") || "Not listed"}</p></div>
        <p className="mut">{!user.free_chat_used ? "First chat free, then " : ""}₹{l.fee} per session · {l.is_online ? "Online now" : "Offline"}</p>
      </div>
      {canBook ? (
        <div className="pad row">
          <Link className="btn grow" to={`/book/${l.id}?mode=chat`}>Chat now</Link>
          <Link className="btn outline grow" to={`/book/${l.id}?mode=call`}>Book a call</Link>
        </div>
      ) : <p className="pad mut center">Log in as a user to book a consultation.</p>}
    </div>
  );
}
