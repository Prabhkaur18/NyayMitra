import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { api } from "../api.js";
import { useAuth } from "../auth.jsx";
import { LawyerCard, TopBar } from "../components/ui.jsx";

export default function Lawyers() {
  const { user } = useAuth();
  const [params, setParams] = useSearchParams();
  const category = params.get("category") || "";
  const q = params.get("q") || "";
  const online = params.get("online") === "true";
  const [text, setText] = useState(q);
  const [list, setList] = useState(null);
  const [err, setErr] = useState("");

  useEffect(() => {
    const p = new URLSearchParams();
    if (category) p.set("category", category);
    if (q) p.set("q", q);
    if (online) p.set("online", "true");
    setList(null);
    api(`/api/lawyers?${p}`).then(setList).catch((e) => setErr(e.message));
  }, [category, q, online]);

  function update(next) {
    const p = new URLSearchParams(params);
    Object.entries(next).forEach(([k, v]) => (v ? p.set(k, v) : p.delete(k)));
    setParams(p);
  }

  return (
    <div className="phone">
      <TopBar title={category ? `${category} lawyers` : "Lawyers"} />
      <div className="pad col">
        <form onSubmit={(e) => { e.preventDefault(); update({ q: text }); }}>
          <input className="in" aria-label="Search lawyers" placeholder="Search by name, city or language" value={text} onChange={(e) => setText(e.target.value)} />
        </form>
        <div className="chips">
          <button className={`chip ${online ? "on" : ""}`} onClick={() => update({ online: online ? "" : "true" })}>Online now</button>
          {category && <button className="chip on" onClick={() => update({ category: "" })}>{category} ✕</button>}
        </div>
        {err && <p className="err">{err}</p>}
        {list === null && !err && <p className="mut">Loading…</p>}
        {list && list.length === 0 && <p className="mut">No lawyers found. Try a different search.</p>}
        {list && <div className="list">{list.map((l) => <LawyerCard key={l.id} l={l} user={user} />)}</div>}
      </div>
    </div>
  );
}
