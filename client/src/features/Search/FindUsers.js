import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { format } from "date-fns";
import "./FindUsers.css";
import "../Follow/ProfileCard.css";

function FindUsers({ backendURL }) {
  const [search, setSearch] = useState("");
  const [results, setResults] = useState([]);
  const [suggestedUsers, setSuggestedUsers] = useState([]);
  const navigate = useNavigate();

  useEffect(() => {
    fetch(`${backendURL}/api/users/suggestions`, { credentials: "include" })
      .then((res) => res.json())
      .then((data) => {
        if (Array.isArray(data)) {
          setSuggestedUsers(data);
        } else {
          console.error("Unexpected suggestions format:", data);
          setSuggestedUsers([]);
        }
      })
      .catch((err) => {
        console.error("Failed to fetch suggestions:", err);
        setSuggestedUsers([]);
      });
  }, [backendURL]);

  const handleSearch = () => {
    fetch(`${backendURL}/api/users/search?query=${search}`, {
      credentials: "include",
    })
      .then((res) => res.json())
      .then((data) => setResults(data));
  };

  const handleInputChange = (e) => {
    const value = e.target.value;
    setSearch(value);
    if (value.trim() === "") {
      setResults([]);
    }
  };

  const handleViewProfile = (id) => {
    navigate(`/users/${id}`);
  };

  return (
    <div className="find-friends-page">
      <section className="search-section">
        <h2>Find Users</h2>
        <div className="search-bar">
          <input
            value={search}
            onChange={handleInputChange}
            placeholder="Search users"
          />
          <button onClick={handleSearch}>Search</button>
        </div>
        {results.length > 0 && (
          <ul className="search-results">
            {results.map((user) => (
              <li key={user._id} className="profile-card">
                <img
                  src={user.profilePicture || "/default-avatar.png"}
                  alt="User avatar"
                  className="profile-avatar"
                />
                <div className="profile-info">
                  <h3>{user.username}</h3>
                  <p>{user.email}</p>
                  <p>
                    <strong>Joined:</strong>{" "}
                    {user.createdAt ? format(new Date(user.createdAt), "PPP") : "N/A"}
                  </p>
                  {user.bio && (
                    <p className="profile-bio-preview">
                      {user.bio?.split(/\s+/).slice(0, 50).join(" ")}
                      {user.bio?.split(/\s+/).length > 50 && "…"}
                    </p>
                  )}
                  <button
                    className="profile-view-button"
                    onClick={() => handleViewProfile(user._id)}
                  >
                    View Profile
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="suggested-section">
        <h3>Suggested People to Follow</h3>
        <ul style={{ listStyle: "none", padding: 0, margin: 0 }}>
          {suggestedUsers.map((user) => (
            <li className="profile-card" key={user._id}>
              <img
                src={user.profilePicture || "/default-avatar.png"}
                alt="User avatar"
                className="profile-avatar"
              />
              <div className="profile-info">
                <h3>{user.username}</h3>
                <p>{user.email}</p>
                <p>
                  <strong>Joined:</strong>{" "}
                  {user.createdAt ? format(new Date(user.createdAt), "PPP") : "N/A"}
                </p>
                <p><strong>Bio:</strong></p>
                <p className="profile-bio-preview">
                  {user.bio
                    ? `${user.bio.split(/\s+/).slice(0, 50).join(" ")}${user.bio.split(/\s+/).length > 50 ? "…" : ""}`
                    : "This user has no bio"}
                </p>
                <div>
                  <button
                    className="profile-view-button"
                    onClick={() => handleViewProfile(user._id)}
                  >
                    View Profile
                  </button>
                </div>
              </div>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

export default FindUsers;