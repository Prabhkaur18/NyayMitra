import { Navigate, Route, Routes } from "react-router-dom";
import { RequireAuth } from "./auth.jsx";
import Landing from "./pages/Landing.jsx";
import Signup from "./pages/Signup.jsx";
import Login from "./pages/Login.jsx";
import Home from "./pages/Home.jsx";
import Disha from "./pages/Disha.jsx";
import Lawyers from "./pages/Lawyers.jsx";
import LawyerProfile from "./pages/LawyerProfile.jsx";
import Booking from "./pages/Booking.jsx";
import ChatRoom from "./pages/ChatRoom.jsx";
import Consultations from "./pages/Consultations.jsx";
import Dashboard from "./pages/Dashboard.jsx";

const guard = (el) => <RequireAuth>{el}</RequireAuth>;

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Landing />} />
      <Route path="/signup" element={<Signup />} />
      <Route path="/login" element={<Login />} />
      <Route path="/home" element={guard(<Home />)} />
      <Route path="/disha" element={guard(<Disha />)} />
      <Route path="/lawyers" element={guard(<Lawyers />)} />
      <Route path="/lawyers/:id" element={guard(<LawyerProfile />)} />
      <Route path="/book/:id" element={guard(<Booking />)} />
      <Route path="/chat/:id" element={guard(<ChatRoom />)} />
      <Route path="/consultations" element={guard(<Consultations />)} />
      <Route path="/dashboard" element={guard(<Dashboard />)} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
