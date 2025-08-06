import React, { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { format } from "date-fns";
import Layout from "../../components/Layout/Layout";
import "./Profile.css";

function PublicProfile({ backendURL, user, friends }) {
    const { id } = useParams();
    const navigate = useNavigate();
    const [profile, setProfile] = useState(null);
    const [currentUser, setCurrentUser] = useState(null);
    const [isFollowing, setIsFollowing] = useState(false);
    const [ready, setReady] = useState(false);
    const [messageStatus, setMessageStatus] = useState("");
    const [showRequestModal, setShowRequestModal] = useState(false);
    const [requestMessage, setRequestMessage] = useState("");
    const [messageError, setMessageError] = useState("");

    useEffect(() => {
        const loadProfileData = async () => {
            try {
                const [profileRes, currentUserRes] = await Promise.all([
                    fetch(`${backendURL}/api/users/${id}`, { credentials: "include" }),
                    fetch(`${backendURL}/api/users/profile`, { credentials: "include" }),
                ]);

                if (!profileRes.ok || !currentUserRes.ok) throw new Error("Fetch failed");

                const profileData = await profileRes.json();
                const currentUserData = await currentUserRes.json();

                setProfile(profileData);
                setCurrentUser(currentUserData);

                const followingIds = Array.isArray(currentUserData.following)
                    ? currentUserData.following.map(f => (typeof f === "object" ? f._id : f).toString())
                    : [];

                setIsFollowing(followingIds.includes(id));
                setReady(true);
            } catch (err) {
                console.error("Error loading profile:", err);
                navigate("/");
            }
        };

        loadProfileData();
    }, [backendURL, id, navigate]);

    const handleUnfollow = () => {
        fetch(`${backendURL}/api/users/${id}/unfollow`, {
            method: "POST",
            credentials: "include",
        })
            .then(res => res.json())
            .then(data => {
                alert(data.message || "Unfollowed");
                setIsFollowing(false);
            })
            .catch(() => alert("Failed to unfollow"));
    };

    const handleFollow = () => {
        fetch(`${backendURL}/api/users/${id}/follow`, {
            method: "POST",
            credentials: "include",
        })
            .then(res => res.json())
            .then(data => {
                alert(data.message || "Followed");
                setIsFollowing(true);
            })
            .catch(() => alert("Failed to follow"));
    };

    const handleOpenRequestModal = () => {
        setRequestMessage("");
        setMessageError("");
        setShowRequestModal(true);
    };

    const handleSendRequest = () => {
        // Limit to 50 words
        if (requestMessage.trim().split(/\s+/).length > 50) {
            setMessageError("Message must be 50 words or less.");
            return;
        }
        fetch(`${backendURL}/api/chat/request`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            credentials: "include",
            body: JSON.stringify({ toUserId: id, requestMessage }),
        })
            .then(res => res.json())
            .then(data => {
                setShowRequestModal(false);
                setMessageStatus(data.message || "Request sent.");
            })
            .catch(() => setMessageStatus("Failed to send message request."));
    };

    if (!ready) return (
        <Layout user={user} friends={friends} backendURL={backendURL}>
            <p>Loading profile...</p>
        </Layout>
    );

    const isOwnProfile = currentUser?._id === id;

    return (
        <Layout user={user} friends={friends} backendURL={backendURL}>
            <div className="profile-page">
                <button onClick={() => navigate(-1)}>← Back</button>
                <h1>{profile.username}'s Profile</h1>

                {!isOwnProfile && (
                    <div style={{ display: "flex", gap: "0.5rem", marginBottom: "1rem" }}>
                        <button
                            onClick={isFollowing ? handleUnfollow : handleFollow}
                            className="unfollow-button"
                        >
                            {isFollowing ? "🚫 Unfollow" : "➕ Follow"}
                        </button>
                        <button
                            onClick={handleOpenRequestModal}
                            style={{ background: "#e6f0ff", border: "1px solid #b3d1ff", borderRadius: "4px", padding: "0.4em 1em" }}
                        >
                            💬 Message
                        </button>
                    </div>
                )}

                {messageStatus && !isOwnProfile && (
                    <div style={{ marginBottom: "1rem", color: "#0074d9" }}>{messageStatus}</div>
                )}

                {profile.profilePicture && (
                    <img
                        src={profile.profilePicture}
                        alt={`${profile.username}'s profile`}
                        style={{ width: 60, height: 60, borderRadius: "50%", marginBottom: "1rem" }}
                    />
                )}
                <p><strong>Email:</strong> {profile.email}</p>
                <p><strong>Joined:</strong> {profile.createdAt ? format(new Date(profile.createdAt), "PPP") : "N/A"}</p>
                <p><strong>Bio:</strong></p>
                <p>{profile.bio || "No bio provided."}</p>

                {showRequestModal && (
                    <div className="modal-overlay">
                        <div className="modal-content">
                            <h3>Send a message request</h3>
                            <textarea
                                value={requestMessage}
                                onChange={e => setRequestMessage(e.target.value)}
                                placeholder="Write a message (max 50 words)..."
                                rows={4}
                                style={{ width: "100%" }}
                            />
                            {messageError && <div style={{ color: "red" }}>{messageError}</div>}
                            <div style={{ marginTop: 8 }}>
                                <button onClick={handleSendRequest}>Send</button>
                                <button onClick={() => setShowRequestModal(false)} style={{ marginLeft: 8 }}>Cancel</button>
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </Layout>
    );
}

export default PublicProfile;