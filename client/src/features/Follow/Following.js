import React, { useEffect, useState } from "react";
import { format } from "date-fns";
import "./ProfileCard.css";


function Following({ backendURL }) {
    const [following, setFollowing] = useState([]);
    const [error, setError] = useState(null);

    useEffect(() => {
        fetch(`${backendURL}/api/users/following`, {
            credentials: "include",
        })
            .then((res) => res.json())
            .then((data) => {
                if (Array.isArray(data)) {
                    setFollowing(data);
                } else {
                    setFollowing([]);
                    setError("Unexpected response format.");
                }
            })
            .catch((err) => {
                console.error("Error fetching following:", err);
                setError("Failed to fetch following list.");
            });
    }, [backendURL]);

    return (
        <div>
            <h2>You’re Following</h2>
            {error && <p style={{ color: "crimson" }}>{error}</p>}

            {following.length === 0 ? (
                <p>You’re not following anyone yet.</p>
            ) : (
                <ul>
                    {following.map((user) => (
                        <li key={user._id} className="profile-card">
                            <img
                                src={user.profilePicture || "/default-avatar.png"}
                                alt="User avatar"
                                className="profile-avatar"
                            />
                            <div className="profile-info">
                                <h3>{user.username}</h3>
                                <p>{user.email}</p>
                                <p><strong>Joined:</strong> {user.createdAt ? format(new Date(user.createdAt), "PPP") : "N/A"}</p>
                                <p><strong>Bio:</strong></p>
                                <p className="profile-bio-preview">
                                    {user.bio
                                        ? `${user.bio.split(/\s+/).slice(0, 50).join(" ")}${user.bio.split(/\s+/).length > 50 ? "…" : ""}`
                                        : "This user has no bio"}
                                </p>
                                <button
                                    className="profile-view-button"
                                    onClick={() => window.location.href = `/users/profile/${user._id}`}
                                >
                                    View Profile
                                </button>
                            </div>
                        </li>
                    ))}
                </ul>
            )}
        </div>
    );
}

export default Following;