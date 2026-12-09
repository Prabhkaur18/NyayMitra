import { useEffect, useState } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import { api } from "../api.js";
import { useAuth } from "../auth.jsx";
import { Avatar, TopBar } from "../components/ui.jsx";

export default function Booking() {
  const { id } = useParams();
  const nav = useNavigate();
  const [params] = useSearchParams();
  const { user, refresh } = useAuth();
  const [mode, setMode] = useState(params.get("mode") === "call" ? "call" : "chat");
  const [l, setL] = useState(null);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => { api(`/api/lawyers/${id}`).then(setL).catch((e) => setErr(e.message)); }, [id]);

  const free = mode === "chat" && !user.free_chat_used;

  async function start() {
    setBusy(true);
    setErr("");
    try {
      const b = await api("/api/bookings", { method: "POST", body: { lawyer_id: Number(id), mode } });
      await refresh();
      nav(`/chat/${b.id}`, { replace: true });
    } catch (e) {
      setErr(e.message);
      setBusy(false);
    }
  }

  return (
    <div className="phone">
      <TopBar title="Book a consultation" />
      <div className="pad col">
        {l && (
          <div className="card row">
            <Avatar name={l.name} />
            <div><b>{l.name}</b><p className="mut">{l.category}</p>{l.is_sample && <p className="tag">Sample profile</p>}</div>
          </div>
        )}
        <div>
          <b>How would you like to consult?</b>
          <div className="row" style={{ marginTop: 8 }}>
            <button className={`btn grow ${mode === "chat" ? "" : "outline"}`} onClick={() => setMode("chat")}>Chat</button>
            <button className={`btn grow ${mode === "call" ? "" : "outline"}`} onClick={() => setMode("call")}>Call</button>
          </div>
        </div>
        <div className="card">
          {free ? (
            <><b>First chat: Free</b><p className="mut">One free chat per account.</p></>
          ) : (
            <><b>₹{l ? l.fee : "…"} per session</b><p className="mut">{mode === "call" ? "Calls are not part of the free chat." : "Your free chat has been used."}</p></>
          )}
        </div>
        <p className="mut">Payments are simulated in this demo. No money is charged.{mode === "call" ? " Calls are simulated too: you will coordinate in the chat." : ""}</p>
        {err && <p className="err" role="alert">{err}</p>}
        <button className="btn" onClick={start} disabled={busy || !l}>{busy ? "Please wait…" : free ? "Start free chat" : `Confirm and start (₹${l ? l.fee : "…"})`}</button>
      </div>
    </div>
  );
}
