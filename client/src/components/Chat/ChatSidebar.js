import React, { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import "./ChatSidebar.css";

function ChatSidebar({ backendURL, currentUser, socket, roomNotifications, setRoomNotifications }) {
  const [privateRooms, setPrivateRooms] = useState([]);
  const [groupRooms, setGroupRooms] = useState([]);
  const [activeTab, setActiveTab] = useState("private");
  const { roomId } = useParams();
  const navigate = useNavigate();

  useEffect(() => {
    fetch(`${backendURL}/api/chat/rooms`, { credentials: "include" })
      .then(res => res.json())
      .then(data => {
        setPrivateRooms(data.privateRooms || []);
        setGroupRooms(data.groupRooms || []);
        console.log(data);
      });
  }, [backendURL]);

  useEffect(() => {
    if (roomId && setRoomNotifications) {
      setRoomNotifications(prev => {
        const updated = { ...prev };
        delete updated[roomId];
        return updated;
      });
    }
  }, [roomId, setRoomNotifications]);

  if (!currentUser || !currentUser._id) {
    return <div className="chat-sidebar">Loading...</div>;
  }

  const renderRoom = (room, isGroup = false) => {
    const isActive = room._id === roomId;

    // Extract display name
    const displayName = isGroup
      ? room.group?.name?.trim() || "Unnamed Group"
      : room.users.find(u => u._id !== currentUser._id)?.username || "Unknown";

    // Extract subtitle
    const subtitle = isGroup
      ? `${room.users.length} member${room.users.length !== 1 ? "s" : ""}`
      : room.users.find(u => u._id !== currentUser._id)?.email || "";

    return (
      <li
        key={room._id}
        className={`chat-room-list-item${isActive ? " active" : ""}`}
        onClick={() => navigate(`/chat/${room._id}`)}
        style={{ position: "relative" }}
      >
        <div>
          <b>{displayName}</b>
          <div style={{ fontSize: "0.9em", color: "#888" }}>{subtitle}</div>
        </div>
        {roomNotifications?.[room._id] > 0 && (
          <span className="chat-room-unread-badge">
            {roomNotifications[room._id] > 99 ? "99+" : roomNotifications[room._id]}
          </span>
        )}
      </li>
    );
  };


  return (
    <div className="chat-sidebar">
      <div className="chat-tabs">
        <button
          className={activeTab === "private" ? "active-tab" : ""}
          onClick={() => setActiveTab("private")}
        >
          Private Chats
        </button>
        <button
          className={activeTab === "group" ? "active-tab" : ""}
          onClick={() => setActiveTab("group")}
        >
          Group Chats
        </button>
      </div>

      <h3 style={{ margin: "1em 0 1em 1em", position: "relative" }}>
        {activeTab === "private" ? "Private Chats" : "Group Chats"}
      </h3>

      <ul className="chat-room-list">
        {activeTab === "private"
          ? privateRooms.map(room => renderRoom(room))
          : groupRooms.map(room => renderRoom(room, true))}
      </ul>
    </div>
  );
}

export default ChatSidebar;