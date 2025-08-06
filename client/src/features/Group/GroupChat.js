import React, { useEffect, useRef, useState } from "react";
import io from "socket.io-client";
import "./GroupChat.css";

const GroupChat = ({ chatRoomId, backendURL, currentUser }) => {
    const [messages, setMessages] = useState([]);
    const [text, setText] = useState("");
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const [pendingImage, setPendingImage] = useState(null);
    const socketRef = useRef(null);
    const messagesEndRef = useRef(null);
    const textareaRef = useRef(null);

    useEffect(() => {
        if (messagesEndRef.current) {
            messagesEndRef.current.scrollIntoView({ behavior: "smooth" });
        }
    }, [messages]);

    useEffect(() => {
        if (textareaRef.current) {
            if (text === "") {
                textareaRef.current.style.height = "auto";
                textareaRef.current.style.height = "30px";
            } else {
                textareaRef.current.style.height = "auto";
                textareaRef.current.style.height = textareaRef.current.scrollHeight + "px";
            }
        }
    }, [text]);

    useEffect(() => {
        const socket = io(backendURL, { withCredentials: true });
        socketRef.current = socket;

        if (currentUser?._id) socket.emit("register", currentUser._id);
        if (chatRoomId) socket.emit("joinRoom", chatRoomId);

        socket.on("new_message", (msg) => {
            if (msg.roomId === chatRoomId) {
                setMessages(prev => [...prev, msg]);
            }
        });

        return () => socket.disconnect();
    }, [backendURL, currentUser, chatRoomId]);

    useEffect(() => {
        if (!chatRoomId) return;
        setLoading(true);

        fetch(`${backendURL}/api/chat/room/${chatRoomId}`, {
            credentials: "include"
        })
            .then(res => res.json())
            .then(data => {
                setMessages(data.room?.messages || []);
                setLoading(false);
            })
            .catch(() => {
                setError("Failed to load group chat room.");
                setLoading(false);
            });
    }, [chatRoomId, backendURL]);

    const sendMessage = async () => {
        if (!text.trim() && !pendingImage) return;

        let imageUrl = null;
        if (pendingImage) {
            const formData = new FormData();
            formData.append("image", pendingImage);
            const res = await fetch(`${backendURL}/api/chat/room/${chatRoomId}/upload`, {
                method: "POST",
                body: formData,
                credentials: "include"
            });
            const data = await res.json();
            imageUrl = data.imageUrl;
        }

        await fetch(`${backendURL}/api/chat/room/${chatRoomId}/message`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            credentials: "include",
            body: JSON.stringify({ text, image: imageUrl })
        });

        setText("");
        setPendingImage(null);
    };

    const handleInputChange = (e) => {
        setText(e.target.value);
        if (textareaRef.current) {
            textareaRef.current.style.height = "auto";
            textareaRef.current.style.height = textareaRef.current.scrollHeight + "px";
        }
    };

    const handleInputKeyDown = (e) => {
        if (e.key === "Enter" && !e.shiftKey) {
            e.preventDefault();
            sendMessage();
        }
    };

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

    return (
        <div className="group-chat-container">
            <div className="group-chat-header">
                <h3>Group Chat</h3>
            </div>

            {loading ? (
                <p>Loading chat...</p>
            ) : error ? (
                <p style={{ color: "red" }}>{error}</p>
            ) : (
                <>
                    <div className="group-chat-messages">
                        {messages.length === 0 && <div className="group-chat-empty">No messages yet.</div>}
                        {messages.map((msg, idx) => {
                            const isOwn = msg.sender === currentUser._id || msg.sender?._id === currentUser._id;
                            return (
                                <div key={msg._id || idx} className={`group-chat-message${isOwn ? " own" : ""}`}>
                                    {!isOwn && (
                                        <div className="group-chat-sender">{msg.senderName || "Unknown"}</div>
                                    )}
                                    <div className="group-chat-text">
                                        {msg.image && (
                                            <img
                                                src={`${backendURL}${msg.image}`}
                                                alt="chat-img"
                                                style={{ maxWidth: "100%", borderRadius: 6, marginBottom: msg.text ? 8 : 0 }}
                                            />
                                        )}
                                        {msg.text && <div>{msg.text}</div>}
                                    </div>
                                    <div className="group-chat-time">{new Date(msg.timestamp).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</div>
                                </div>
                            );
                        })}
                        <div ref={messagesEndRef} />
                    </div>

                    <form
                        className="group-chat-input-form"
                        onSubmit={e => {
                            e.preventDefault();
                            sendMessage();
                        }}
                    >
                        <textarea
                            ref={textareaRef}
                            value={text}
                            onChange={handleInputChange}
                            placeholder="Type a message..."
                            className="group-chat-input"
                            onPaste={handlePaste}
                            onKeyDown={handleInputKeyDown}
                            rows={1}
                        />
                        <label className="group-chat-upload-btn">
                            📎
                            <input
                                type="file"
                                accept="image/*"
                                style={{ display: "none" }}
                                onChange={e => setPendingImage(e.target.files[0])}
                            />
                        </label>
                        <button type="submit" className="group-chat-send-btn">Send</button>
                    </form>

                    {pendingImage && (
                        <div style={{ margin: "0.5em 0" }}>
                            <img src={URL.createObjectURL(pendingImage)} alt="preview" style={{ maxWidth: 120, borderRadius: 6 }} />
                            <button onClick={() => setPendingImage(null)} style={{ marginLeft: 8 }}>Remove</button>
                        </div>
                    )}
                </>
            )}
        </div>
    );
};

export default GroupChat;