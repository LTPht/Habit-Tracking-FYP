import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

function InGroup({ backendURL, currentUser }) {
  const [groups, setGroups] = useState([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    if (!currentUser?._id) return;
    setLoading(true);
    fetch(`${backendURL}/api/group/all`, { credentials: "include" })
      .then(res => res.json())
      .then(data => {
        const userId = String(currentUser._id);
        const userGroups = data.groups
          ? data.groups.filter(group => {
              // Handle creator as object or string
              const creatorId =
                typeof group.creator === "object"
                  ? String(group.creator._id)
                  : String(group.creator);
              // Handle members as array of objects or strings
              const memberIds = Array.isArray(group.members)
                ? group.members.map(m =>
                    m && typeof m === "object" && m._id
                      ? String(m._id)
                      : String(m)
                  )
                : [];
              return memberIds.includes(userId) || creatorId === userId;
            })
          : [];
        setGroups(userGroups);
      })
      .finally(() => setLoading(false));
  }, [backendURL, currentUser]);

  if (!currentUser?._id) {
    return <div>Loading user...</div>;
  }

  return (
    <div>
      <h2>Your Groups</h2>
      {loading ? (
        <div>Loading groups...</div>
      ) : groups.length === 0 ? (
        <div>You are not a member of any groups.</div>
      ) : (
        <ul>
          {groups.map(group => (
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
      )}
    </div>
  );
}

export default InGroup;