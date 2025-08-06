import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import "./Login.css";

function Login({ backendURL }) {
  const [form, setForm] = useState({ email: "", password: "" });
  const [message, setMessage] = useState("");
  const navigate = useNavigate();

  const handleLogin = async (e) => {
    e.preventDefault();
    const res = await fetch(`${backendURL}/api/users/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify(form),
    });

    if (res.ok) {
      window.location.href = "/dashboard";
    } else {
      setMessage("Invalid credentials");
    }
  };

  return (
    <div className="login-page-container">
      <div className="login-card">
        <h1 className="login-title">Welcome to Habit Tracker</h1>
        <form className="login-form" onSubmit={handleLogin}>
          <input
            type="email"
            placeholder="Email"
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
            required
            className="login-input"
          />
          <input
            type="password"
            placeholder="Password"
            value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })}
            required
            className="login-input"
          />
          <button type="submit" className="login-btn">Login</button>
        </form>
        <div className="login-divider">or</div>
        <a href={`${backendURL}/auth/google`} className="login-google-link">
          <button className="login-google-btn">Login or Register with Google</button>
        </a>
        <div className="login-footer">
          <span>Don’t have an account?</span>
          <button className="login-register-btn" onClick={() => navigate("/register")}>
            Register
          </button>
        </div>
        {message && <p className="login-message">{message}</p>}
      </div>
    </div>
  );
}

export default Login;