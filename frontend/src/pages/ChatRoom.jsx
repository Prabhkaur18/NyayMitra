import { useEffect, useRef, useState } from "react";
import { useParams } from "react-router-dom";
import { api, getToken, wsUrl } from "../api.js";
import { useAuth } from "../auth.jsx";
import { Avatar } from "../components/ui.jsx";

export default function ChatRoom() {
  const { id } = useParams();
  const { user } = useAuth();
  const me = user.role === "lawyer" ? "lawyer" : "user";
  const [booking, setBooking] = useState(null);
  const [msgs, setMsgs] = useState([]);
  const [text, setText] = useState("");
  const [ended, setEnded] = useState(false);
  const [err, setErr] = useState("");
  const [live, setLive] = useState(false);
  const wsRef = useRef(null);
  const bottom = useRef(null);

  useEffect(() => {
    api(`/api/bookings/${id}`).then((b) => { setBooking(b); if (b.status === "ended") setEnded(true); }).catch((e) => setErr(e.message));
  }, [id]);

  // Live connection. If it drops (serverless connections close after a while) we reconnect,
  // and the server resends the history, so we skip messages we already have.
  useEffect(() => {
    let closed = false;
    let timer;
    function connect() {
      const ws = new WebSocket(wsUrl(`/api/ws/bookings/${id}?token=${encodeURIComponent(getToken())}`));
      wsRef.current = ws;
      ws.onopen = () => setLive(true);
      ws.onmessage = (ev) => {
        const d = JSON.parse(ev.data);
        if (d.type === "message") setMsgs((prev) => (prev.some((m) => m.id === d.message.id) ? prev : [...prev, d.message]));
        else if (d.type === "ended") setEnded(true);
        else if (d.type === "error") setErr(d.error);
      };
      ws.onclose = (ev) => {
        setLive(false);
        if (!closed && ev.code !== 4403) timer = setTimeout(connect, 2000);
      };
    }
    connect();
    return () => { closed = true; clearTimeout(timer); wsRef.current?.close(); };
  }, [id]);

  useEffect(() => { bottom.current?.scrollIntoView({ behavior: "smooth" }); }, [msgs]);

  async function send(e) {
    e.preventDefault();
    const t = text.trim();
    if (!t || ended) return;
    setText("");
    const ws = wsRef.current;
    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(t);
    } else {
      try {
        const m = await api(`/api/bookings/${id}/messages`, { method: "POST", body: { text: t } });
        setMsgs((prev) => (prev.some((x) => x.id === m.id) ? prev : [...prev, m]));
      } catch (ex) { setErr(ex.message); }
    }
  }

  async function endChat() {
    if (!window.confirm("End this chat? Neither of you will be able to send more messages.")) return;
    try { await api(`/api/bookings/${id}/end`, { method: "POST" }); setEnded(true); } catch (ex) { setErr(ex.message); }
  }

  const other = booking ? (me === "lawyer" ? booking.user.name : booking.lawyer.name) : "";
  return (
    <div className="phone" style={{ height: "100vh" }}>
      <div className="top bar">
        {other && <Avatar name={other} size={44} />}
        <div className="grow">
          <b>{other || "Chat"}</b>
          <p className="soft" style={{ fontSize: 13 }}>{ended ? "Chat ended" : live ? "Connected" : "Reconnecting…"}</p>
        </div>
        {!ended && <button className="btn ghost" onClick={endChat}>End chat</button>}
      </div>
      <div className="chat grow">
        <p className="mut center small">Either of you can end this chat.{booking?.mode === "call" ? " Calls are simulated in this demo, so coordinate here." : ""}</p>
        {msgs.map((m) => (
          <div key={m.id} className={`bubble ${m.sender_role === me ? "mine" : "theirs"}`}>{m.text}</div>
        ))}
        {ended && <p className="mut center">This chat has ended.</p>}
        {err && <p className="err center" role="alert">{err}</p>}
        <div ref={bottom} />
      </div>
      <form className="inputbar" onSubmit={send}>
        <input className="in grow" aria-label="Type a message" placeholder="Type a message" value={text} onChange={(e) => setText(e.target.value)} disabled={ended} maxLength={2000} />
        <button className="btn" disabled={ended || !text.trim()}>Send</button>
      </form>
    </div>
  );
}
