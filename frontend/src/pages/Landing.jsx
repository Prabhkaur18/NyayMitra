import { useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { api } from "../api.js";
import { useAuth } from "../auth.jsx";
import { Compass } from "../components/ui.jsx";

const CATEGORIES = [
  ["Family", "Divorce, custody, maintenance"],
  ["Property", "Rent, deposits, disputes"],
  ["Criminal", "FIR, bail, complaints"],
  ["Consumer", "Refunds, defective goods"],
  ["Cyber", "Online fraud, harassment"],
  ["Employment", "Salary dues, dismissal"],
];

const STEPS = [
  ["Tell Disha what happened", "Describe your problem in plain English or Hindi. Disha tells you which area of law it falls under. Using Disha is optional."],
  ["Pick a lawyer", "Browse by category, city or language, and see who is online right now."],
  ["Chat live", "Your first chat is free. After that, each lawyer sets their own fee."],
];

export function useDemo() {
  const { login } = useAuth();
  const nav = useNavigate();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  async function start(dest = "/home") {
    setBusy(true);
    setErr("");
    try {
      const res = await api("/api/auth/demo", { method: "POST" });
      login(res.token, res.user);
      nav(typeof dest === "string" ? dest : "/home", { replace: true });
    } catch (e) {
      setErr("The demo could not start. Please try again in a few seconds.");
      setBusy(false);
    }
  }
  return { start, busy, err };
}

export default function Landing() {
  const { user, loading } = useAuth();
  const demo = useDemo();
  if (!loading && user) return <Navigate to={user.role === "lawyer" ? "/dashboard" : "/home"} replace />;

  return (
    <div className="landing">
      <header className="l-hero">
        <nav className="l-nav">
          <div className="row">
            <img src="/logo.png" alt="" width="40" height="40" style={{ borderRadius: "50%" }} />
            <b style={{ fontSize: 20 }}>NyayMitra</b>
          </div>
          <div className="row">
            <Link className="toplink" to="/login">Log in</Link>
            <Link className="btn ghost" to="/signup">Sign up</Link>
          </div>
        </nav>
        <div className="l-hero-body">
          <div className="l-hero-text">
            <h1>Find the right lawyer, and talk to them in minutes.</h1>
            <p>
              Not sure what kind of lawyer you need? Tell Disha, our AI guide, what happened. Then chat live with an
              advocate who handles exactly that. Your first chat is free.
            </p>
            <div className="row wrap" style={{ marginTop: 28 }}>
              <button className="btn big" onClick={() => demo.start()} disabled={demo.busy}>
                {demo.busy ? "Starting the demo…" : "Try the demo"}
              </button>
              <Link className="btn outline-light big" to="/signup">Create an account</Link>
            </div>
            <p className="soft small" style={{ marginTop: 12 }}>The demo needs no sign-up. It opens a fresh visitor account.</p>
            {demo.err && <p className="err light" role="alert">{demo.err}</p>}
          </div>
          <img className="l-seal" src="/seal.png" alt="NyayMitra seal: Sach ka saathi" width="300" height="300" />
        </div>
      </header>

      <main className="l-main">
        <section>
          <h2>How it works</h2>
          <ol className="l-steps">
            {STEPS.map(([t, d], i) => (
              <li key={t}>
                <span className="l-num">{i + 1}</span>
                <b>{t}</b>
                <p className="mut">{d}</p>
              </li>
            ))}
          </ol>
        </section>

        <section className="l-disha">
          <div>
            <h2 className="row"><Compass size={28} /> Meet Disha</h2>
            <p className="mut" style={{ marginTop: 10 }}>
              Disha reads your problem, explains it simply, names the area of law and shows lawyers who handle it. It
              gives general information, not legal advice, and it never guesses deadlines or outcomes.
            </p>
          </div>
          <div className="l-sample" aria-label="Example conversation with Disha">
            <p className="mut small">Example</p>
            <div className="bubble mine">My landlord is not returning my security deposit after I moved out.</div>
            <div className="bubble theirs">
              This is usually a <b>Property</b> matter. Collect your rent agreement and payment receipts, and send the
              landlord a written request first. A property advocate can tell you the right next step.
            </div>
            <span className="btn small-btn">See Property lawyers</span>
          </div>
        </section>

        <section>
          <h2>What can NyayMitra help with?</h2>
          <div className="l-cats">
            {CATEGORIES.map(([c, d]) => (
              <button key={c} className="card l-cat" onClick={() => demo.start(`/lawyers?category=${c}`)} disabled={demo.busy}>
                <b>{c}</b>
                <p className="mut">{d}</p>
              </button>
            ))}
          </div>
        </section>

        <section className="l-lawyer card">
          <div className="grow">
            <h2>Are you a lawyer?</h2>
            <p className="mut">Set your own fee, practice areas and languages, and go online when you are free to take chats.</p>
          </div>
          <Link className="btn outline" to="/signup?role=lawyer">Join as a lawyer</Link>
        </section>

        <p className="mut small center l-note">
          NyayMitra is a demo project. Lawyer profiles are fictional samples, and payments and calls are simulated.
          Please do not enter real case details.
        </p>
      </main>
    </div>
  );
}
