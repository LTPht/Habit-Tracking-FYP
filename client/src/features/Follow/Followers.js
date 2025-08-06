import React, { useEffect, useState } from "react";
import { format } from "date-fns";

function Followers({ backendURL }) {
    const [followers, setFollowers] = useState([]);

    useEffect(() => {
        fetch(`${backendURL}/api/users/followers`, {
            credentials: "include",
        })
            .then((res) => res.json())
            .then((data) => setFollowers(data));
    }, [backendURL]);

    return (
        <div>
            <h2>Your Followers</h2>
            {followers.length === 0 ? (
                <p>No one’s following you yet.</p>
            ) : (
                <ul>
                    {followers.map((user) => (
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

export default Followers;