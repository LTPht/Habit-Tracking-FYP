import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { format } from "date-fns";
import ReactModal from "react-modal";
import "./Profile.css";

ReactModal.setAppElement("#root");

function Profile({ backendURL }) {
  const [user, setUser] = useState(null);
  const [newUsername, setNewUsername] = useState("");
  const [bio, setBio] = useState("");
  const [newPw, setNewPw] = useState("");
  const [currPw, setCurrPw] = useState("");
  const [selectedFile, setSelectedFile] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    const controller = new AbortController();
    fetch(`${backendURL}/api/users/profile`, {
      credentials: "include",
      signal: controller.signal,
    })
      .then((res) => {
        if (!res.ok) throw new Error("Unauthorized");
        return res.json();
      })
      .then((data) => {
        setUser(data);
        setNewUsername(data.username || "");
        setBio(data.bio || "");
      })
      .catch((err) => {
        if (err.name !== "AbortError") navigate("/");
      });
    return () => controller.abort();
  }, [backendURL, navigate]);

  const handleSaveAll = async () => {
    try {
      const updateRes = await fetch(`${backendURL}/api/users/profile`, {
        method: "PUT",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username: newUsername, bio }),
      });
      const updated = await updateRes.json();
      if (updateRes.ok) setUser((prev) => ({ ...prev, ...updated }));
      else throw new Error(updated.error || "Profile update failed");

      if (selectedFile) {
        const formData = new FormData();
        formData.append("profilePicture", selectedFile);
        const picRes = await fetch(`${backendURL}/api/users/profile-picture`, {
          method: "PATCH",
          credentials: "include",
          body: formData,
        });
        const picData = await picRes.json();
        if (picRes.ok)
          setUser((prev) => ({ ...prev, profilePicture: picData.profilePicture }));
        else throw new Error(picData.error || "Image upload failed");
      }

      if (!user.googleId && newPw && currPw) {
        const pwRes = await fetch(`${backendURL}/api/users/change-password`, {
          method: "POST",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ currentPassword: currPw, newPassword: newPw }),
        });
        const pwData = await pwRes.json();
        if (!pwRes.ok) throw new Error(pwData.error || "Password update failed");
        setCurrPw("");
        setNewPw("");
      }

      alert("Profile updated!");
      setShowModal(false);
    } catch (err) {
      alert(err.message || "Something went wrong");
    }
  };

  if (!user) return <p>Loading...</p>;

  return (
    <div>
      <button onClick={() => navigate("/dashboard")}>← Back to Dashboard</button>
      <h1>Your Profile</h1>

      {user.profilePicture && (
        <img
          src={user.profilePicture}
          alt={`${user.username}'s profile`}
          style={{ width: 60, height: 60, borderRadius: "50%", marginBottom: "1rem" }}
        />
      )}
      <p><strong>Username:</strong> {user.username}</p>
      <p><strong>Email:</strong> {user.email}</p>
      <p><strong>Joined:</strong> {user.createdAt ? format(new Date(user.createdAt), "PPP") : "N/A"}</p>
      <p><strong>Bio:</strong> {user.bio || "No bio yet."}</p>
      <button onClick={() => setShowModal(true)}>✏️ Edit Profile</button>
      <div>
        <a href={`${backendURL}/auth/logout`}>
          <button>Logout</button>
        </a>
      </div>

      <ReactModal
        isOpen={showModal}
        onRequestClose={() => setShowModal(false)}
        contentLabel="Edit Profile"
        className="profile-modal"
        overlayClassName="profile-modal-overlay"
      >
        <h2>Edit Your Profile</h2>

        <label>Username</label>
        <input
          type="text"
          value={newUsername}
          onChange={(e) => setNewUsername(e.target.value)}
        />

        <label>Bio</label>
        <textarea
          value={bio}
          onChange={(e) => setBio(e.target.value)}
          rows={3}
        />

        <label>New Profile Picture</label>
        <input
          type="file"
          accept="image/*"
          onChange={(e) => setSelectedFile(e.target.files[0])}
        />

        {!user.googleId && (
          <>
            <h2>Change Password</h2>
            <label>Current Password</label>
            <input
              type="password"
              value={currPw}
              onChange={(e) => setCurrPw(e.target.value)}
            />
            <label>New Password</label>
            <input
              type="password"
              value={newPw}
              onChange={(e) => setNewPw(e.target.value)}
            />
          </>
        )}

        <div className="modal-actions">
          <button onClick={handleSaveAll}>✅ Save Changes</button>
          <button onClick={() => setShowModal(false)}>Cancel</button>
        </div>
      </ReactModal>
    </div>
  );
}

export default Profile;