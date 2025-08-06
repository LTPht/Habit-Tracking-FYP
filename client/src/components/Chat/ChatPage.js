import React, { useState, useEffect } from "react";
import ChatSidebar from "./ChatSidebar";
import Chat from "../../features/Chat/Chat";
import { useParams } from "react-router-dom";
import "./ChatPage.css";

function ChatPage({ backendURL, currentUser, socket }) {
  const { roomId } = useParams();
  const [roomNotifications, setRoomNotifications] = useState({});

  // Listen for new_message events globally
  useEffect(() => {
    if (!socket) return;
    const handleNewMessage = ({ roomId: incomingRoomId }) => {
      // Only show notification if not currently viewing this room
      if (incomingRoomId !== roomId) {
        setRoomNotifications((prev) => ({
          ...prev,
          [incomingRoomId]: (prev[incomingRoomId] || 0) + 1,
        }));
      }
    };
    socket.on("new_message", handleNewMessage);
    return () => socket.off("new_message", handleNewMessage);
  }, [socket, roomId]);

  return (
    <div className="chat-page-container">
      <ChatSidebar
        backendURL={backendURL}
        currentUser={currentUser}
        socket={socket}
        roomNotifications={roomNotifications}
        setRoomNotifications={setRoomNotifications}
      />
      {roomId ? (
        <Chat
          backendURL={backendURL}
          currentUser={currentUser}
          socket={socket}
          roomNotifications={roomNotifications}
          setRoomNotifications={setRoomNotifications}
        />
      ) : (
        <div
          style={{
            flex: 1,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            color: "#888",
          }}
        >
          Select a chat to start messaging.
        </div>
      )}
    </div>
  );
}

export default ChatPage;