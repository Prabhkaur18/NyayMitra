import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../auth.jsx";

export default function Splash() {
  const nav = useNavigate();
  const { user, loading } = useAuth();
  useEffect(() => {
    if (loading) return;
    const t = setTimeout(() => nav(user ? "/home" : "/signup", { replace: true }), 1800);
    return () => clearTimeout(t);
  }, [loading, user, nav]);
  return (
    <div className="splash">
      <img src="/seal.png" alt="NyayMitra, Sach ka saathi" width="260" height="260" />
      <div className="dots"><span /><span /><span /></div>
    </div>
  );
}
