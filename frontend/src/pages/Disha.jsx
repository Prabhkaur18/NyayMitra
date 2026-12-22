import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { api, apiBase, getToken } from "../api.js";
import { useAuth } from "../auth.jsx";
import { Compass, LawyerCard, TopBar } from "../components/ui.jsx";

const EXAMPLES = ["My landlord is not returning my security deposit", "Someone cheated me in an online payment", "My company has not paid my salary for two months"];
const GREETING = "Hi, I am Disha! How can I help you today?";
const CATEGORY = /\n?\s*\**\s*Category:\s*([A-Za-z/ ,&]+?)\s*\**\s*\.?\s*$/i;
const KNOWN = ["Family", "Property", "Criminal", "Consumer", "Cyber", "Employment"];
const pickCategory = (raw) => KNOWN.find((k) => raw.toLowerCase().includes(k.toLowerCase()));

function renderBold(text) {
  return text.split(/(\*\*[^*]+\*\*)/g).map((part, i) =>
    part.startsWith("**") && part.endsWith("**") ? <strong key={i}>{part.slice(2, -2)}</strong> : part
  );
}
function Matches({ category }) {
  const { user } = useAuth();
  const [list, setList] = useState(null);
  useEffect(() => { api(`/api/lawyers?category=${encodeURIComponent(category)}&limit=2`).then(setList).catch(() => setList([])); }, [category]);
  return (
    <div className="matches col">
      <p className="mut small"><b>{category}</b> lawyers who can help</p>
      {list === null && <p className="mut small">Finding lawyers…</p>}
      {list && list.length > 0 && <div className="list">{list.map((l) => <LawyerCard key={l.id} l={l} user={user} />)}</div>}
      <Link className="btn small-btn" to={`/lawyers?category=${category}`}>See all {category} lawyers</Link>
    </div>
  );
}

export default function Disha() {
  const [msgs, setMsgs] = useState([{ role: "assistant", content: GREETING, greeting: true }]);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const bottom = useRef(null);
  useEffect(() => { bottom.current?.scrollIntoView({ behavior: "smooth" }); }, [msgs]);

  async function send(e) {
    e.preventDefault();
    const t = text.trim();
    if (!t || busy) return;
    setText("");
    setBusy(true);
    const history = [...msgs.filter((m) => !m.greeting), { role: "user", content: t }];
    setMsgs([...msgs, { role: "user", content: t }, { role: "assistant", content: "" }]);
    const setLast = (fn) => setMsgs((prev) => { const c = [...prev]; c[c.length - 1] = { ...c[c.length - 1], content: fn(c[c.length - 1].content) }; return c; });
    try {
      const res = await fetch(`${apiBase}/api/disha/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${getToken()}` },
        body: JSON.stringify({ messages: history.map(({ role, content }) => ({ role, content })) }),
      });
      if (!res.ok || !res.body) throw new Error("Disha is unavailable right now.");
      const reader = res.body.getReader();
      const dec = new TextDecoder();
      let buf = "";
      for (;;) {
        const { value, done } = await reader.read();
        if (done) break;
        buf += dec.decode(value, { stream: true });
        const parts = buf.split("\n\n");
        buf = parts.pop();
        for (const part of parts) {
          if (!part.startsWith("data:")) continue;
          const d = JSON.parse(part.slice(5));
          if (d.token) setLast((c) => c + d.token);
          if (d.error) setLast(() => d.error);
        }
      }
    } catch (ex) {
      setLast(() => ex.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="phone" style={{ height: "100vh" }}>
      <TopBar title="Disha" icon={<Compass />} right={null} />
      <p className="soft small" style={{ background: "var(--navy)", margin: 0, padding: "0 20px 12px" }}>General information, not legal advice.</p>
      <div className="chat grow">
        {msgs.map((m, i) => {
          const match = m.role === "assistant" ? m.content.match(CATEGORY) : null;
          const shown = match ? m.content.replace(CATEGORY, "") : m.content;
          return (
            <div key={i} className="col">
              <div className={`bubble ${m.role === "user" ? "mine" : "theirs"}`}>{shown ? renderBold(shown) : "…"}</div>
              {match && pickCategory(match[1]) && !(busy && i === msgs.length - 1) && <Matches category={pickCategory(match[1])} />}
            </div>
          );
        })}
        {msgs.length === 1 && (
          <div className="chips">
            {EXAMPLES.map((x) => <button key={x} type="button" className="chip" onClick={() => setText(x)}>{x}</button>)}
          </div>
        )}
        <Link className="mut" to="/lawyers" style={{ fontWeight: 600 }}>Not sure? Browse lawyers instead</Link>
        <div ref={bottom} />
      </div>
      <form className="inputbar" onSubmit={send}>
        <input className="in grow" aria-label="Describe your issue" placeholder="Describe your issue" value={text} onChange={(e) => setText(e.target.value)} maxLength={2000} />
        <button className="btn" disabled={busy || !text.trim()}>Send</button>
      </form>
    </div>
  );
}
