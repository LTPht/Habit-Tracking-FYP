import React from "react";
import { useNavigate } from "react-router-dom";
import NotificationPanel from "../../features/Notification/NotificationPanel";
import "./Topbar.css";

function TopBar({ backendURL, user }) {
  const navigate = useNavigate();

  return (
    <div className="app-top-bar">
      <div className="app-top-bar-left">
        <span className="app-logo">Habit Tracker</span>
      </div>
      <div className="app-top-bar-right">
        <NotificationPanel backendURL={backendURL} />
        {user && (
          <button
            className="topbar-profile-btn"
            onClick={() => navigate("/users/profile")}
            style={{
              display: "flex",
              alignItems: "center",
              background: "none",
              border: "none",
              cursor: "pointer",
              marginLeft: "1rem",
              padding: 0,
            }}
            title="Go to your profile"
          >
            <img
              src={user.profilePicture}
              alt="Profile"
              style={{
                width: "2em",
                height: "2em",
                borderRadius: "50%",
                objectFit: "cover",
                marginRight: "0.5em",
                border: "1px solid #eee",
              }}
            />
            <span style={{ fontWeight: 600, color: "#333" }}>{user.username}</span>
          </button>
        )}
      </div>
    </div>
  );
}

export default TopBar;