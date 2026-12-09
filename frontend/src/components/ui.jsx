import { Link, useNavigate } from "react-router-dom";

export function Compass({ size = 24 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 28 28" fill="none" stroke="#C8963E" strokeWidth="2" strokeLinejoin="round" aria-hidden="true">
      <circle cx="14" cy="14" r="12" />
      <path d="M14 5l3.5 9h-7z" fill="#C8963E" />
      <path d="M14 23l-3.5-9h7z" />
    </svg>
  );
}

export function Brand() {
  return (
    <div className="row">
      <img src="/logo.png" alt="" width="36" height="36" style={{ borderRadius: "50%" }} />
      <b style={{ fontSize: 20 }}>NyayMitra</b>
    </div>
  );
}

export function TopBar({ title, back = true, right, icon }) {
  const nav = useNavigate();
  return (
    <div className="top bar">
      {back && (
        <button className="iconbtn" onClick={() => nav(-1)} aria-label="Go back">
          ←
        </button>
      )}
      <div className="grow row">
        {icon}
        <b style={{ fontSize: 18 }}>{title}</b>
      </div>
      {right}
    </div>
  );
}

export function Avatar({ name, size = 52 }) {
  const initials = name.replace(/^Adv\.\s*/i, "").split(/\s+/).map((w) => w[0]).join("").slice(0, 2).toUpperCase();
  return (
    <div className="avatar" style={{ width: size, height: size, fontSize: size / 3 }}>
      {initials}
    </div>
  );
}

export function DishaButton() {
  return (
    <Link to="/disha" className="disha-fab" aria-label="Ask Disha, our AI guide">
      <Compass /> Ask Disha
    </Link>
  );
}

export function LawyerCard({ l, user }) {
  const price = user && !user.free_chat_used ? `First chat free · ₹${l.fee} after` : `₹${l.fee} per session`;
  return (
    <Link to={`/lawyers/${l.id}`} className="card row start link">
      <Avatar name={l.name} />
      <div className="grow">
        <b>{l.name}</b>
        <p className="mut">
          {l.practice_areas.slice(0, 2).join(", ") || l.category} · {l.languages.join(", ")}
        </p>
        <p className="mut">
          {price} · {l.is_online ? "Online" : "Offline"}
        </p>
        {l.is_sample && <p className="tag">Sample profile</p>}
      </div>
    </Link>
  );
}
