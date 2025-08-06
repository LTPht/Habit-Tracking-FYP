import React, { useEffect, useState, useRef } from "react";
import { io } from "socket.io-client";
import "./NotificationPanel.css";

function NotificationPanel({ backendURL }) {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [count, setCount] = useState(0);
  const [chatRequests, setChatRequests] = useState([]);
  const [chatLoading, setChatLoading] = useState(true);
  const [groupJoinRequests, setGroupJoinRequests] = useState([]);
  const [groupLoading, setGroupLoading] = useState(true);
  const socketRef = useRef(null);

  useEffect(() => {
    // Initial fetch for current state
    setLoading(true);
    fetch(`${backendURL}/api/habits/notifications`, { credentials: "include" })
      .then(res => res.json())
      .then(data => setCount(data.count || 0))
      .finally(() => setLoading(false));

    setChatLoading(true);
    fetch(`${backendURL}/api/chat/requests`, { credentials: "include" })
      .then(res => res.json())
      .then(data => setChatRequests(Array.isArray(data) ? data : []))
      .finally(() => setChatLoading(false));

    setGroupLoading(true);
    fetch(`${backendURL}/api/group/join-requests`, { credentials: "include" })
      .then(res => res.json())
      .then(data => setGroupJoinRequests(Array.isArray(data) ? data : []))
      .finally(() => setGroupLoading(false));

    // Setup socket connection
    socketRef.current = io(backendURL, { withCredentials: true });

    // Listen for habit notification updates
    socketRef.current.on("habitNotification", (data) => {
      setCount(data.count || 0);
    });

    // Listen for chat request updates
    socketRef.current.on("chatRequest", (data) => {
      setChatRequests(prev => [data, ...prev]);
    });

    // Listen for chat request removal (e.g., accepted/declined elsewhere)
    socketRef.current.on("chatRequestRemoved", (requestId) => {
      setChatRequests(prev => prev.filter(r => r._id !== requestId));
    });

    // Listen for group join request updates
    socketRef.current.on("groupJoinRequest", (data) => {
      setGroupJoinRequests(prev => [data, ...prev]);
    });

    // Listen for group join request removal
    socketRef.current.on("groupJoinRequestRemoved", (requestId) => {
      setGroupJoinRequests(prev => prev.filter(r => r._id !== requestId));
    });

    return () => {
      if (socketRef.current) {
        socketRef.current.disconnect();
      }
    };
  }, [backendURL]);

  // Accept/Decline handlers for chat
  const handleAccept = (requestId) => {
    fetch(`${backendURL}/api/chat/accept`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ requestId }),
    })
      .then(res => res.json())
      .then(data => {
        setChatRequests(prev => prev.filter(r => r._id !== requestId));
        if (data.roomId) window.location.href = `/chat/${data.roomId}`;
      });
  };

  const handleDecline = (requestId) => {
    fetch(`${backendURL}/api/chat/decline`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ requestId }),
    })
      .then(res => res.json())
      .then(() => {
        setChatRequests(prev => prev.filter(r => r._id !== requestId));
      });
  };

  // Accept/Decline handlers for group join requests
  const handleGroupAccept = (requestId) => {
    fetch(`${backendURL}/api/group/join-requests/accept`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ requestId }),
    })
      .then(res => res.json())
      .then(() => {
        setGroupJoinRequests(prev => prev.filter(r => r._id !== requestId));
      });
  };

  const handleGroupDecline = (requestId) => {
    fetch(`${backendURL}/api/group/join-requests/decline`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ requestId }),
    })
      .then(res => res.json())
      .then(() => {
        setGroupJoinRequests(prev => prev.filter(r => r._id !== requestId));
      });
  };

  const notificationCount =
    (count > 0 ? 1 : 0) +
    chatRequests.length +
    groupJoinRequests.length;

  return (
    <div className="notification-panel-container">
      <button
        className="notification-bell-btn"
        aria-label="Show notifications"
        onClick={() => setOpen(o => !o)}
        style={{ position: "relative" }}
      >
        <span role="img" aria-label="bell" style={{ fontSize: "2em" }}>🔔</span>
        {notificationCount > 0 && (
          <span className="notification-badge">{notificationCount}</span>
        )}
      </button>
      {open && (
        <div className="notification-panel">
          <div style={{ marginBottom: "0.5em" }}>
            {loading
              ? "Checking habits..."
              : count > 0
                ? <>You have <strong>{count}</strong> habit{count > 1 ? "s" : ""} left today. Keep going!</>
                : <>🎉 All habits completed for today!</>
            }
          </div>
          <hr style={{ margin: "0.5em 0" }} />
          <div>
            {chatLoading ? (
              <div>Loading...</div>
            ) : (
              chatRequests.map(req => (
                <div key={req._id} style={{ margin: "0.5em 0", background: "#f6f8fa", borderRadius: 4, padding: "0.5em" }}>
                  <span>
                    <b>{req.from?.username || req.from?.email || "Someone"}</b> wants to chat.
                  </span>
                  {req.requestMessage && (
                    <div style={{ margin: "0.5em 0", fontStyle: "italic", color: "#333" }}>
                      "{req.requestMessage}"
                    </div>
                  )}
                  <div style={{ marginTop: 4 }}>
                    <button
                      style={{ marginRight: 8, background: "#d1ffd6", border: "1px solid #b2e6b2", borderRadius: 3, cursor: "pointer" }}
                      onClick={() => handleAccept(req._id)}
                    >
                      Accept
                    </button>
                    <button
                      style={{ background: "#ffd6d6", border: "1px solid #e6b2b2", borderRadius: 3, cursor: "pointer" }}
                      onClick={() => handleDecline(req._id)}
                    >
                      Decline
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
          <div>
            {groupLoading ? (
              <div>Loading...</div>
            ) : (
              groupJoinRequests.map(req => (
                <div key={req._id} style={{ margin: "0.5em 0", background: "#f0f7ff", borderRadius: 4, padding: "0.5em" }}>
                  <span>
                    <b>{req.from?.username || req.from?.email || "Someone"}</b> wants to join <b>{req.group?.name || "your group"}</b>.
                  </span>
                  {req.requestMessage && (
                    <div style={{ margin: "0.5em 0", fontStyle: "italic", color: "#333" }}>
                      "{req.requestMessage}"
                    </div>
                  )}
                  <div style={{ marginTop: 4 }}>
                    <button
                      style={{ marginRight: 8, background: "#d1e6ff", border: "1px solid #b2cbe6", borderRadius: 3, cursor: "pointer" }}
                      onClick={() => handleGroupAccept(req._id)}
                    >
                      Accept
                    </button>
                    <button
                      style={{ background: "#ffd6d6", border: "1px solid #e6b2b2", borderRadius: 3, cursor: "pointer" }}
                      onClick={() => handleGroupDecline(req._id)}
                    >
                      Decline
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default NotificationPanel;