import React, { useState, useEffect } from "react";
import ReactModal from "react-modal";
import "./YourGroup.css";

ReactModal.setAppElement("#root");

function YourGroup({ backendURL }) {
  const [yourGroups, setYourGroups] = useState([]);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [isPublic, setIsPublic] = useState(true);
  const [editId, setEditId] = useState(null);
  const [editName, setEditName] = useState("");
  const [editDescription, setEditDescription] = useState("");
  const [showEditModal, setShowEditModal] = useState(false);
  const [showCreateModal, setShowCreateModal] = useState(false);

  // Fetch only groups created by the current user
  useEffect(() => {
    fetch(`${backendURL}/api/group/owned`, { credentials: "include" })
      .then(res => res.json())
      .then(data => setYourGroups(data.groups || []));
  }, [backendURL]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const res = await fetch(`${backendURL}/api/group`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ name, description, isPublic }),
    });
    const data = await res.json();
    if (data.group) {
      setYourGroups(prev => [...prev, data.group]);
      setName("");
      setDescription("");
      setIsPublic(true);
    }
  };

  const handleEdit = (group) => {
    setEditId(group._id);
    setEditName(group.name);
    setEditDescription(group.description || "");
    setIsPublic(group.isPublic);
    setShowEditModal(true);
  };

  const handleEditSubmit = async (e) => {
    e.preventDefault();
    const res = await fetch(`${backendURL}/api/group/${editId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ name: editName, description: editDescription, isPublic: isPublic }),
    });
    if (res.ok) {
      setYourGroups(groups =>
        groups.map(g =>
          g._id === editId ? { ...g, name: editName, description: editDescription, isPublic: isPublic } : g
        )
      );
      setEditId(null);
      setEditName("");
      setEditDescription("");
      setIsPublic(isPublic);
      setShowEditModal(false);
    }
  };

  const handleDelete = async (groupId) => {
    if (!window.confirm("Are you sure you want to delete this group?")) return;
    const res = await fetch(`${backendURL}/api/group/${groupId}`, {
      method: "DELETE",
      credentials: "include",
    });
    if (res.ok) {
      setYourGroups(groups => groups.filter(g => g._id !== groupId));
    }
  };

  return (
    <div>
      <h2>Your Groups <button onClick={() => setShowCreateModal(true)}>Create Group</button></h2>
      <ul>
        {yourGroups.length === 0 && <li>No groups created by you.</li>}
        {yourGroups.map(group => (
          <li key={group._id} style={{ listStyleType: "none", marginBottom: "1em" }}>
            <b>{group.name}</b> ({group.isPublic ? "Public" : "Private"})
            <span style={{ marginLeft: "0.5em", color: "#888" }}>
              {group.description}
            </span>
            <button style={{ marginLeft: "1em" }} onClick={() => handleEdit(group)}>
              Edit
            </button>
            <button style={{ marginLeft: "0.5em", color: "red" }} onClick={() => handleDelete(group._id)}>
              Delete
            </button>        
             <hr style={{ margin: "0.5em 0" }} />
          </li>
        ))}
      </ul>
      <ReactModal
        isOpen={showCreateModal}
        onRequestClose={() => setShowCreateModal(false)}
        contentLabel="Create Group"
        className="group-modal"
        overlayClassName="group-modal-overlay"
      >
        <h3>Create a Group </h3>
        <form onSubmit={handleSubmit}>
          <input
            value={name}
            onChange={e => setName(e.target.value)}
            placeholder="Group Name" required
            style={{ marginBottom: "0.5em", width: "100%" }}
          />
          <textarea
            value={description}
            onChange={e => setDescription(e.target.value)}
            placeholder="Description"
            style={{ marginBottom: "0.5em", width: "100%", height: "100px" }}
          />
          <div style={{ display: "flex", alignItems: "center", gap: "0.5em", marginBottom: "0.5em" }}>
            <label>Public Group</label>
            <input
              id="publicGroup"
              type="checkbox"
              checked={isPublic}
              onChange={e => setIsPublic(e.target.checked)}
            />
          </div>
          <button type="submit">
            Create Group
          </button>
          <button type="button" onClick={() => setShowCreateModal(false)} style={{ marginLeft: "0.5em" }}>
            Cancel
          </button>
        </form>
      </ReactModal>
      <ReactModal
        isOpen={showEditModal}
        onRequestClose={() => setShowEditModal(false)}
        contentLabel="Edit Group"
        className="group-modal"
        overlayClassName="group-modal-overlay"
      >
        <h3>Edit Group</h3>
        <form onSubmit={handleEditSubmit}>
          <input
            value={editName}
            onChange={e => setEditName(e.target.value)}
            required
            placeholder="Group Name"
            style={{ marginBottom: "0.5em", width: "100%" }}
          />
          <textarea
            value={editDescription}
            onChange={e => setEditDescription(e.target.value)}
            placeholder="Description"
            style={{ marginBottom: "0.5em", width: "100%", height: "100px" }}
          />
          <div style={{ display: "flex", alignItems: "center", gap: "0.5em", marginBottom: "0.5em" }}>
            <label>Public Group</label>
            <input
              id="publicGroup"
              type="checkbox"
              checked={isPublic}
              onChange={e => setIsPublic(e.target.checked)}
            />
          </div>
          <div>
            <button type="submit">Save</button>
            <button type="button" onClick={() => setShowEditModal(false)} style={{ marginLeft: "0.5em" }}>
              Cancel
            </button>
          </div>
        </form>
      </ReactModal>
    </div>
  );
}

export default YourGroup;