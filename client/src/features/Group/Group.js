import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

function Group({ backendURL, currentUser }) {
  const [allGroups, setAllGroups] = useState([]);
  const navigate = useNavigate();

  // Fetch all groups (public and private)
  useEffect(() => {
    fetch(`${backendURL}/api/group/all`, { credentials: "include" })
      .then(res => {
        return res.json();
      })
      .then(data => {
        const userId = String(currentUser._id);
        const filteredGroups = data.groups
          ? data.groups.filter(group => {
              const creatorId =
                typeof group.creator === "object"
                  ? String(group.creator._id)
                  : String(group.creator);
              const memberIds = Array.isArray(group.members)
                ? group.members.map(id =>
                    typeof id === "object" && id !== null && id._id
                      ? String(id._id)
                      : String(id)
                  )
                : [];
              return (
                !memberIds.includes(userId) &&
                creatorId !== userId
              );
            })
          : [];
        setAllGroups(filteredGroups);
      })
      .catch(err => {
        console.error("Error fetching groups:", err);
      });
  }, [backendURL, currentUser]);

  return (
    <div>
      <h2>Explore Groups</h2>
      <ul>
        {allGroups.length === 0 && <li>No groups available.</li>}
        {allGroups.map(group => (
          <li key={group._id}>
            <b>{group.name}</b> ({group.isPublic ? "Public" : "Private"})
            {" | "}
            Owner: {group.creator?.username || group.creatorName || group.creator}
            {" | "}
            Members: {Array.isArray(group.members) ? group.members.length : 0}
            <button
              style={{ marginLeft: "1em" }}
              onClick={() => navigate(`/group/view/${group._id}`)}
            >
              View Group
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default Group;