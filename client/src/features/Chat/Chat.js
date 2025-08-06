import React, { useEffect, useRef, useState } from "react";
import { useParams } from "react-router-dom";
import "./Chat.css";

function Chat({ backendURL, currentUser, socket, roomNotifications }) {
    const { roomId } = useParams();
    const [room, setRoom] = useState(null);
    const [messages, setMessages] = useState([]);
    const [input, setInput] = useState("");
    const [pendingImage, setPendingImage] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const messagesEndRef = useRef(null);
    const firstNewMsgRef = useRef(null);
    const textareaRef = useRef(null);

    // Fetch chat room and messages
    useEffect(() => {
        setLoading(true);
        fetch(`${backendURL}/api/chat/room/${roomId}`, {
            credentials: "include",
        })
            .then(res => res.json())
            .then(data => {
                setRoom(data.room);
                setMessages(data.room?.messages || []);
                setLoading(false);
            })
            .catch(() => {
                setError("Failed to load chat room.");
                setLoading(false);
            });
    }, [backendURL, roomId]);

    // Register user with socket
    useEffect(() => {
        if (currentUser?._id) {
            socket.emit("register", currentUser._id);
        }
    }, [currentUser, socket]);

    // Auto-resize textarea
    useEffect(() => {
        if (textareaRef.current) {
            if (input === "") {
                textareaRef.current.style.height = "auto";
                textareaRef.current.style.height = "30px";
            } else {
                textareaRef.current.style.height = "auto";
                textareaRef.current.style.height = textareaRef.current.scrollHeight + "px";
            }
        }
    }, [input]);

    // Calculate first new message index
    const unreadCount = roomNotifications?.[roomId] || 0;
    const firstNewMsgIdx = unreadCount > 0
        ? Math.max(0, messages.length - unreadCount)
        : -1;

    // Scroll to first new message or bottom on messages update
    useEffect(() => {
        if (messages.length > 0) {
            setTimeout(() => {
                if (firstNewMsgRef.current) {
                    firstNewMsgRef.current.scrollIntoView({ behavior: "auto", block: "center" });
                } else {
                    messagesEndRef.current?.scrollIntoView({ behavior: "auto" });
                }
            }, 0);
        }
    }, [messages, firstNewMsgIdx]);

    // Listen for new messages and scroll if near bottom
    useEffect(() => {
        if (!socket || !roomId) return;

        socket.emit("joinRoom", roomId);

        const handleNewMessage = (msg) => {
            if (msg.roomId === roomId && (msg.text || msg.image)) {
                setMessages(prev => [...prev, msg]);
                setTimeout(() => {
                    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
                }, 100);
            }
        };

        socket.on("new_message", handleNewMessage);
        return () => socket.off("new_message", handleNewMessage);
    }, [socket, roomId]);

    // Handle paste event for images
    const handlePaste = (e) => {
        if (e.clipboardData && e.clipboardData.items) {
            for (let i = 0; i < e.clipboardData.items.length; i++) {
                const item = e.clipboardData.items[i];
                if (item.type.indexOf("image") !== -1) {
                    const file = item.getAsFile();
                    setPendingImage(file);
                    e.preventDefault();
                    break;
                }
            }
        }
    };

    const handleSend = async (e) => {
        e.preventDefault();
        if (!input.trim() && !pendingImage) return;

        let imageUrl = null;
        if (pendingImage) {
            const formData = new FormData();
            formData.append("image", pendingImage);
            const res = await fetch(`${backendURL}/api/chat/room/${roomId}/upload`, {
                method: "POST",
                body: formData,
                credentials: "include"
            });
            const data = await res.json();
            imageUrl = data.imageUrl;
        }

        try {
            const res = await fetch(`${backendURL}/api/chat/room/${roomId}/message`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                credentials: "include",
                body: JSON.stringify({ text: input, image: imageUrl })
            });

            const data = await res.json();
            setInput("");
            setPendingImage(null);

            // Let the server emit new_message; don't emit from frontend
            if (!data?.message || (!data.message.text && !data.message.image)) {
                console.warn("Message payload missing");
            }

        } catch (err) {
            console.error("Send message error:", err);
            setError("Failed to send message.");
        }
    };

    const handleInputKeyDown = (e) => {
        if (e.key === "Enter" && !e.shiftKey) {
            e.preventDefault();
            handleSend(e);
        }
    };

    const handleInputChange = (e) => {
        setInput(e.target.value);
        if (textareaRef.current) {
            textareaRef.current.style.height = "auto";
            textareaRef.current.style.height = textareaRef.current.scrollHeight + "px";
        }
    };

    if (loading) return <div className="chat-container">Loading chat...</div>;
    if (error) return <div className="chat-container">{error}</div>;
    if (!room) return <div className="chat-container">Chat room not found.</div>;

    return (
        <div className="chat-container">
            <div className="chat-header">
                <h2>Chat Room</h2>
                <div className="chat-participants">
                    {room.users
                        ?.filter(u => u._id !== currentUser?._id)
                        .map(u =>
                            <span key={u._id} className="chat-participant">
                                {u.username} <span style={{ color: "#888", fontSize: "0.9em" }}>({u.email})</span>
                            </span>
                        )}
                </div>
            </div>
            <div className="chat-messages">
                {messages.length === 0 && <div className="chat-empty">No messages yet.</div>}
                {messages.map((msg, idx) => {
                    const msgDate = new Date(msg.timestamp);
                    const prevMsgDate = idx > 0 ? new Date(messages[idx - 1].timestamp) : null;
                    const todayStr = new Date().toISOString().split("T")[0];
                    const msgDateStr = msgDate.toISOString().split("T")[0];
                    const prevMsgDateStr = prevMsgDate ? prevMsgDate.toISOString().split("T")[0] : null;

                    // Show date if it's the first message, or the date is different from the previous message
                    const showDate = idx === 0 || msgDateStr !== prevMsgDateStr;

                    // Determine if this message is from the current user
                    const isOwn = msg.sender === currentUser._id || msg.sender?._id === currentUser._id;

                    return (
                        <React.Fragment key={msg._id}>
                            {showDate && (
                                <div className="chat-date-divider">
                                    {msgDateStr === todayStr ? "Today" : msgDate.toLocaleDateString()}
                                </div>
                            )}
                            <div className={`chat-message${isOwn ? " own" : ""}`}>
                                {!isOwn && (
                                    <div className="chat-sender">
                                        {msg.senderName || "Unknown"}
                                    </div>
                                )}
                                <div className="chat-text">
                                    {msg.image && (
                                        <img
                                            src={`${backendURL.replace(/\/$/, "")}${msg.image}`}
                                            alt="chat-img"
                                            style={{ maxWidth: "100%", borderRadius: 6, marginBottom: msg.text ? 8 : 0 }}
                                        />
                                    )}
                                    {msg.text}
                                </div>
                                <div className="chat-time">
                                    {msgDate.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                                </div>
                            </div>
                        </React.Fragment>
                    );
                })}
                <div ref={messagesEndRef} />
            </div>
            <form className="chat-input-form" onSubmit={handleSend}>
                <textarea
                    ref={textareaRef}
                    value={input}
                    onChange={handleInputChange}
                    placeholder="Type your message..."
                    className="chat-input"
                    onPaste={handlePaste}
                    onKeyDown={handleInputKeyDown}
                    rows={1}
                />
                <label className="chat-upload-btn">
                    📎
                    <input
                        type="file"
                        accept="image/*"
                        style={{ display: "none" }}
                        onChange={e => setPendingImage(e.target.files[0])}
                    />
                </label>
                <button type="submit" className="chat-send-btn">Send</button>
            </form>
            {pendingImage && (
                <div style={{ margin: "0.5em 0" }}>
                    <img src={URL.createObjectURL(pendingImage)} alt="preview" style={{ maxWidth: 120, borderRadius: 6 }} />
                    <button onClick={() => setPendingImage(null)} style={{ marginLeft: 8 }}>Remove</button>
                </div>
            )}
        </div>
    );
}

export default Chat;