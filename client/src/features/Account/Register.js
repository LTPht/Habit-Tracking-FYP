import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import "./Register.css";

function Register({ backendURL }) {
    const [form, setForm] = useState({
        username: "",
        email: "",
        password: "",
    });
    const [message, setMessage] = useState("");
    const navigate = useNavigate();

    const handleRegister = (e) => {
        e.preventDefault();
        fetch(`${backendURL}/api/users/signup`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(form),
        })
            .then((res) => res.json())
            .then(() => {
                setMessage("Registration successful! Redirecting to login...");
                setTimeout(() => navigate("/"), 1500); // Redirect after 1.5 seconds
            })
            .catch(() => setMessage("Failed to register."));
    };

    return (
        <div className="register-page-container">
            <div className="register-card">
                <button
                    type="button"
                    className="register-back-btn"
                    onClick={() => navigate("/")}
                >
                    Back to Login
                </button>
                <h1 className="register-title">Create Your Account</h1>
                <form className="register-form" onSubmit={handleRegister}>
                    <input
                        type="text"
                        placeholder="Username"
                        value={form.username}
                        onChange={(e) => setForm({ ...form, username: e.target.value })}
                        required
                        className="register-input"
                    />
                    <input
                        type="email"
                        placeholder="Email"
                        value={form.email}
                        onChange={(e) => setForm({ ...form, email: e.target.value })}
                        required
                        className="register-input"
                    />
                    <input
                        type="password"
                        placeholder="Password"
                        value={form.password}
                        onChange={(e) => setForm({ ...form, password: e.target.value })}
                        required
                        className="register-input"
                    />
                    <button type="submit" className="register-btn">Create Account</button>
                </form>
                <div className="register-divider">or</div>
                <a href={`${backendURL}/auth/google`} className="register-google-link">
                    <button className="register-google-btn" type="button">Sign up with Google</button>
                </a>
                {message && <p className="register-message">{message}</p>}
            </div>
        </div>
    );
}

export default Register;
