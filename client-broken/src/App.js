import './App.css';
import React, { useEffect, useState } from "react";


function App() {
  const [user, setUser] = useState(null);
  const backendURL = "http://localhost:5000";

  useEffect(() => {
    fetch(`${backendURL}/auth/current-user`, {
      method: "GET",
      credentials: "include", // Include cookies for session management
    })
      .then((res) => {
        if (!res.ok) throw new Error("Not authenticated");
        return res.json();
      })
      .then((data) => setUser(data.user))
      .catch(() => setUser(null));
  }, []);

  return (
    <div className="App">
      <h1>Habit Tracker</h1>
      {user ? (
        <>
          <p>Welcome, {user.username}!</p>
          <a href={`${backendURL}/auth/logout`}>
            <button>Logout</button>
          </a>
        </>
      ) : (
        <a href={`${backendURL}/auth/google`}>
          <button>Sign in with Google</button>
        </a>
      )}
    </div>
  );
}

export default App;
