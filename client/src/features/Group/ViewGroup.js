import React, { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import ReactModal from "react-modal";
import "./ViewGroup.css";
import GroupChat from "./GroupChat";

ReactModal.setAppElement("#root");

function ViewGroup({ backendURL, currentUser }) {
  const { groupId } = useParams();
  const [group, setGroup] = useState(null);
  const [loading, setLoading] = useState(true);
  const [actionMsg, setActionMsg] = useState("");
  const [joined, setJoined] = useState(false);
  const [showShareModal, setShowShareModal] = useState(false);
  const [userHabits, setUserHabits] = useState([]);
  const [selectedHabit, setSelectedHabit] = useState("");
  const [postContent, setPostContent] = useState("");
  const [postMsg, setPostMsg] = useState("");
  const [posts, setPosts] = useState([]);
  const [members, setMembers] = useState([]);
  const [activeTab, setActiveTab] = useState("posts");
  const [postImage, setPostImage] = useState(null);
  const [showTermsModal, setShowTermsModal] = useState(false);
  const [showOwnerTermsModal, setShowOwnerTermsModal] = useState(false);
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [termsText, setTermsText] = useState("");
  const [showManagementModal, setShowManagementModal] = useState(false);
  const [commentInputs, setCommentInputs] = useState({});
  const navigate = useNavigate();

  // Check if the current user is the creator/owner of the group
  const isOwner =
    currentUser &&
    ((typeof group?.creator === "object" && group.creator._id === currentUser._id) ||
      group?.creator === currentUser._id);
  const isMember =
    currentUser &&
    group?.members &&
    group.members.some(
      m =>
        (typeof m === "object" && m._id ? m._id : m) === currentUser._id
    );

  useEffect(() => {
    if (!groupId || !currentUser) return;

    setLoading(true);

    const loadGroupData = async () => {
      try {
        const resGroup = await fetch(`${backendURL}/api/group/${groupId}?populateMembers=true`, {
          credentials: "include"
        });
        const groupData = await resGroup.json();

        if (!groupData.group) {
          setLoading(false);
          return;
        }

        setGroup(groupData.group);

        const resPosts = await fetch(`${backendURL}/api/groups/${groupId}/posts`, {
          credentials: "include"
        });
        const postsData = await resPosts.json();
        setPosts(postsData.posts || []);
      } catch (error) {
        console.error("Error loading group:", error);
        setPosts([]);
      } finally {
        setLoading(false);
      }
    };
    loadGroupData();
  }, [groupId, backendURL, currentUser]);

  useEffect(() => {
    const fetchTerms = async () => {
      try {
        const res = await fetch(`${backendURL}/api/group/${groupId}/terms`, {
          credentials: "include"
        });

        const data = await res.json();

        const currentUserId = String(currentUser._id);

        // Owner check
        const isOwner =
          (typeof data.creator === "object" && String(data.creator._id) === currentUserId) ||
          String(data.creator) === currentUserId;

        // Member check
        const isMember =
          Array.isArray(data.members) &&
          data.members.some(m =>
            (typeof m === "object" ? String(m._id) : String(m)) === currentUserId
          );

        // Accepted check
        const hasAccepted =
          Array.isArray(data.termsAccepted) &&
          data.termsAccepted.some(id => String(id) === currentUserId);

        if (data.terms && isMember && !isOwner && !hasAccepted) {
          console.log("Opening terms modal");
          setTermsText(data.terms);
          setShowTermsModal(true);
        }

      } catch (err) {
        console.error("Failed to fetch terms:", err);
      }
    };

    if (groupId && currentUser) {
      fetchTerms();
    }
  }, [backendURL, groupId, currentUser]);

  const handleJoinOrRequest = async () => {
    setActionMsg("");
    const url = group.isPublic
      ? `${backendURL}/api/group/${groupId}/join`
      : `${backendURL}/api/group/${groupId}/request`;
    const res = await fetch(url, { method: "POST", credentials: "include" });
    const data = await res.json();
    if (res.ok) {
      setActionMsg(group.isPublic ? "You have joined the group!" : "Join request sent!");
      setJoined(true);
    } else {
      setActionMsg(data.error || "Action failed.");
    }
  };

  const handleSaveTerms = async () => {
    try {
      await fetch(`${backendURL}/api/group/${group._id}/terms`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        credentials: "include",
        body: JSON.stringify({ terms: termsText })
      });

      setShowOwnerTermsModal(false);
    } catch (err) {
      console.error("Failed to save terms", err);
    }
  };

  const handleAgreeToTerms = async () => {
    try {
      await fetch(`${backendURL}/api/group/${group._id}/agreeTerms`, {
        method: "POST",
        credentials: "include"
      });
      setShowTermsModal(false);
      setTermsAccepted(true);
    } catch (err) {
      console.error("Failed to accept terms", err);
    }
  };

  const openShareModal = async () => {
    setShowShareModal(true);
    setPostMsg("");
    setSelectedHabit("");
    setPostContent("");
    setPostImage(null);
    try {
      const res = await fetch(`${backendURL}/api/habits/habits`, { credentials: "include" });
      const data = await res.json();
      console.log("Fetched user habits:", data);
      setUserHabits(data.habits || []);
    } catch (err) {
      console.error("Failed to fetch habits:", err);
      setUserHabits([]);
    }
  };

  const handleShareSubmit = async (e) => {
    e.preventDefault();
    setPostMsg("");
    const formData = new FormData();
    formData.append("habitId", selectedHabit);
    formData.append("content", postContent);
    if (postImage) {
      formData.append("image", postImage);
    }
    const res = await fetch(`${backendURL}/api/group/${groupId}/posts`, {
      method: "POST",
      credentials: "include",
      body: formData,
    });
    const data = await res.json();
    if (res.ok) {
      setPostMsg("Habit shared successfully!");
      setShowShareModal(false);
      setPostImage(null);
      // Fetch posts again to show the new one
      fetch(`${backendURL}/api/group/${groupId}/posts`, { credentials: "include" })
        .then(res => res.json())
        .then(data => setPosts(data.posts || []))
        .catch(() => setPosts([]));
    } else {
      setPostMsg(data.error || "Failed to share habit.");
    }
  };

  const handleLeaveGroup = async () => {
    setActionMsg("");
    const url = `${backendURL}/api/group/${groupId}/leave`;
    const res = await fetch(url, { method: "POST", credentials: "include" });
    const data = await res.json();
    if (res.ok) {
      setActionMsg("You have left the group.");
      setJoined(false);
      // Optionally update group members in state
      setGroup(prev => prev ? {
        ...prev, members: prev.members.filter(m =>
          (typeof m === "object" && m._id ? m._id : m) !== currentUser._id),
      } : prev
      );
    } else {
      setActionMsg(data.error || "Failed to leave group.");
    }
  };

  const handleKickUser = async (userId) => {
    try {
      const res = await fetch(`${backendURL}/api/group/${group._id}/kick/${userId}`, {
        method: "POST",
        credentials: "include"
      });
      const data = await res.json();
      if (data.success) {
        // Optionally remove user from group.members in state
        alert("User kicked and temporarily blocked for 1 day.");
      }
    } catch (err) {
      console.error("Kick user error:", err);
    }
  };

  const handleBlacklistUser = async (userId) => {
    try {
      const res = await fetch(`${backendURL}/api/group/${group._id}/blacklist/${userId}`, {
        method: "POST",
        credentials: "include"
      });
      const data = await res.json();
      if (data.success) {
        alert("User blacklisted.");
      }
    } catch (err) {
      console.error("Blacklist error:", err);
    }
  };

  const handleUnblacklistUser = async (userId) => {
    try {
      const res = await fetch(`${backendURL}/api/group/${group._id}/unblacklist/${userId}`, {
        method: "POST",
        credentials: "include"
      });
      const data = await res.json();
      if (data.success) {
        alert("User removed from blacklist.");
      }
    } catch (err) {
      console.error("Unblacklist error:", err);
    }
  };

  const refreshPosts = async () => {
    try {
      const res = await fetch(`${backendURL}/api/groups/${group._id}/posts`, {
        credentials: "include"
      });
      const data = await res.json();
      setPosts(data.posts);
    } catch (err) {
      console.error("Failed to refresh posts:", err);
    }
  };

  const handleLike = async (postId) => {
    await fetch(`${backendURL}/api/groups/${group._id}/posts/${postId}/like`, {
      method: "POST",
      credentials: "include"
    });
    refreshPosts(); // Re-fetch post data
  };

  const handleDislike = async (postId) => {
    await fetch(`${backendURL}/api/groups/${group._id}/posts/${postId}/dislike`, {
      method: "POST",
      credentials: "include"
    });
    refreshPosts();
  };

  const handleCommentSubmit = async (e, postId) => {
    e.preventDefault();
    const comment = commentInputs[postId];
    if (!comment) return;

    await fetch(`${backendURL}/api/groups/${group._id}/posts/${postId}/comment`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ comment })
    });

    setCommentInputs({ ...commentInputs, [postId]: "" });
    refreshPosts();
  }

  if (loading) return <div>Loading group information...</div>;
  if (!group) return <div>Group not found.</div>;

  return (
    <div className="group-container">
      <h2>{group.name}</h2>
      <p>{group.description || "No description provided."}</p>
      {isOwner ? (
        <div className="group-management">
          <h3>Group Management</h3>
          <p>As the group owner, you will be able to manage the group here.</p>
          <button
            className="group-action-btn"
            onClick={() => setShowOwnerTermsModal(true)}
          >
            {group.terms ? "Edit Terms of Use" : "Create Terms of Use"}
          </button>
          <button
            className="group-action-btn"
            onClick={() => setShowManagementModal(true)}
            style={{ marginLeft: "0.5em" }}
          >
            Manage Members
          </button>
        </div>
      ) : isMember ? (
        <button className="group-action-btn" onClick={handleLeaveGroup}>
          Leave Group
        </button>
      ) : (
        <button className="group-action-btn" onClick={handleJoinOrRequest} disabled={joined}>
          {joined
            ? group.isPublic
              ? "Joined"
              : "Request Sent"
            : group.isPublic
              ? "Join Group"
              : "Request to Join"}
        </button>
      )}

      {/* Tab Navigation for Posts and Members */}
      <div className="mini-task-bar-container">
        <button
          className={`group-action-btn${activeTab === "posts" ? " active" : ""}`}
          onClick={() => setActiveTab("posts")}
        >
          Posts
        </button>
        <button
          className={`group-action-btn${activeTab === "members" ? " active" : ""}`}
          onClick={async () => {
            setActiveTab("members");
            // Fetch members if not already loaded
            if (members.length === 0) {
              try {
                const res = await fetch(`${backendURL}/api/group/${groupId}?populateMembers=true`, { credentials: "include" });
                const data = await res.json();
                setMembers(data.group?.members || []);
              } catch {
                setMembers([]);
              }
            }
          }}
        >
          View Members
        </button>
        <button
          className={`group-action-btn${activeTab === "chat" ? " active" : ""}`}
          onClick={async () => {
            setActiveTab("chat");
          }}
        >
          Group Chat
        </button>
      </div>

      {/* Conditional Content */}
      {activeTab === "posts" && (
        <div style={{ margin: "2em 0" }}>
          <h3>Group Posts</h3>
          {isMember && (
            <div style={{ margin: "1em 0" }}>
              <button
                className="share-habit-btn"
                onClick={openShareModal}
              >
                Share a Habit to this Group
              </button>
            </div>
          )}
          <hr style={{ margin: "0.5em 0" }} />
          {posts.length === 0 ? (
            <div>No posts yet.</div>
          ) : (
            <ul>
              {posts && posts.length > 0 && (
                posts.map(post => (
                  <li key={post._id} className="post-item" style={{ marginBottom: "2em" }}>
                    <div>
                      <b>{post.user?.username || "Someone"}</b> shared: <b>{post.habit?.name || "a habit"}</b>
                    </div>

                    {post.image && (
                      <img
                        src={backendURL + post.image}
                        alt="Post"
                        style={{ maxWidth: "100%", maxHeight: 300, margin: "0.5em 0" }}
                      />
                    )}

                    <div style={{ marginBottom: "0.5em" }}>{post.content}</div>
                    <div style={{ fontSize: "0.9em", color: "#888", marginBottom: "0.5em" }}>
                      {new Date(post.createdAt).toLocaleString()}
                    </div>

                    {/* Reactions */}
                    <div style={{ display: "flex", alignItems: "center", gap: "1em", marginBottom: "0.5em" }}>
                      <button onClick={() => handleLike(post._id)} className="reaction-btn">👍 {post.likes?.length || 0}</button>
                      <button onClick={() => handleDislike(post._id)} className="reaction-btn">👎 {post.dislikes?.length || 0}</button>
                    </div>

                    {/* Comments */}
                    <div style={{ marginTop: "1em" }}>
                      <form onSubmit={(e) => handleCommentSubmit(e, post._id)}>
                        <input
                          type="text"
                          value={commentInputs[post._id] || ""}
                          onChange={(e) =>
                            setCommentInputs({ ...commentInputs, [post._id]: e.target.value })
                          }
                          placeholder="Add a comment..."
                          style={{ padding: "0.4em 0.8em", width: "80%", marginRight: "0.5em" }}
                        />
                        <button type="submit">Comment</button>
                      </form>

                      {post.comments?.length > 0 && (
                        <ul style={{ listStyle: "none", paddingLeft: 0, marginTop: "0.5em" }}>
                          {post.comments.map((c, index) => (
                            <li key={index} style={{ marginBottom: "0.5em", fontSize: "0.9em" }}>
                              <b>{c.user?.username || "User"}:</b> {c.text}
                              <div style={{ color: "#999", fontSize: "0.8em" }}>
                                {new Date(c.createdAt).toLocaleString()}
                              </div>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  </li>
                )))}
            </ul>
          )}
        </div>
      )}

      {activeTab === "members" && (
        <div style={{ margin: "2em 0" }}>
          <h3>Group Members</h3>
          <div className="members-grid">
            {members.length === 0 ? (
              <div>No members found.</div>
            ) : (
              console.log("Members state:", members),
              members.map(user => (
                <div className="user-card" key={user._id}>
                  <img src={user.profilePicture} alt="Profile" className="suggested-avatar" />
                  <p className="suggested-username" style={{ fontWeight: "bold", margin: 0 }}>{user.username}</p>
                  <p className="email" style={{ color: "#888", margin: 0 }}>{user.email}</p>
                  <button
                    style={{ marginTop: "0.5em" }}
                    onClick={() => navigate(`/users/${user._id}`)}
                  >
                    View Profile
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      )}
      {activeTab === "chat" && (
        <div>
          <GroupChat
            chatRoomId={group.chatRoom}
            backendURL={backendURL}
            currentUser={currentUser}
          />
        </div>
      )}
      {activeTab === "chat" && !isMember && (
        <div style={{ margin: "2em 0", color: "#666" }}>
          You must join this group to view or participate in the group chat.
        </div>
      )}
      {/* Action message display */}
      {actionMsg && <div style={{ marginTop: "1em", color: "#007b00" }}>{actionMsg}</div>}

      {/* Share Habit Modal */}
      <ReactModal
        isOpen={showShareModal}
        onRequestClose={() => setShowShareModal(false)}
        contentLabel="Share Habit"
        className="profile-modal"
        overlayClassName="profile-modal-overlay"
      >
        <h3>Share a Habit</h3>
        <form onSubmit={handleShareSubmit} encType="multipart/form-data">
          <label>
            Choose a habit:
            <select
              value={selectedHabit}
              onChange={e => setSelectedHabit(e.target.value)}
              required
              style={{ marginLeft: "0.5em" }}
            >
              <option value="">-- Select --</option>
              {userHabits.length === 0 ? (
                <option value="" disabled>
                  No habits found. Create a habit first!
                </option>
              ) : (
                userHabits.map(habit => (
                  <option key={habit._id} value={habit._id}>
                    {habit.name}
                  </option>
                ))
              )}
            </select>
          </label>
          <br />
          <label>
            Your post:
            <textarea
              value={postContent}
              onChange={e => setPostContent(e.target.value)}
              placeholder="Write something about this habit..."
              rows={3}
              style={{ width: "100%", marginTop: "0.5em" }}
              required
            />
          </label>
          <br />
          <label>
            Image (optional):
            <input
              type="file"
              accept="image/*"
              onChange={e => setPostImage(e.target.files[0])}
              style={{ marginLeft: "0.5em" }}
            />
          </label>
          <div style={{ marginTop: "1em" }}>
            <button type="submit">
              Share
            </button>
            <button type="button" onClick={() => setShowShareModal(false)} style={{ marginLeft: "0.5em" }}>
              Cancel
            </button>
          </div>
          {postMsg && <div style={{ marginTop: "1em", color: "#007b00" }}>{postMsg}</div>}
        </form>
      </ReactModal>

      {/* Terms of Use Modal */}
      {showTermsModal && (
        <div className="terms-modal">
          <h4>Terms of Use</h4>
          <p>{group.terms}</p>
          <button onClick={handleAgreeToTerms}>I Agree</button>
          <button onClick={() => setShowTermsModal(false)}>Cancel</button>
        </div>
      )}
      {showOwnerTermsModal && (
        <div className="modal-overlay">
          <div className="modal-content">
            <h4>{group.terms ? "Edit Terms of Use" : "Create Terms of Use"}</h4>
            <textarea
              value={termsText}
              onChange={e => setTermsText(e.target.value)}
              rows={6}
              placeholder="Write the group's terms of use here..."
              style={{ width: "100%", padding: "0.5em", marginBottom: "1em" }}
            />
            <button onClick={handleSaveTerms}>Save Terms</button>
            <button onClick={() => setShowOwnerTermsModal(false)}>Cancel</button>
          </div>
        </div>
      )}

      {/* Member Management Modal */}
      <ReactModal
        isOpen={showManagementModal}
        onRequestClose={() => setShowManagementModal(false)}
        contentLabel="Manage Group Members"
        className="member-modal"
        overlayClassName="overlay"
      >
        <h2>Member Controls</h2>
        <ul className="member-list">
          {group.members && group.members.length > 0 ? (
            group.members
              .filter(member => member._id !== currentUser._id)
              .map((member) => (
                <li key={member._id}>
                  <strong>{member.username || "Unnamed"}</strong>
                  <button
                    onClick={() => handleKickUser(member._id)}
                    className="kick-btn"
                  >
                    Kick (1-day block)
                  </button>
                  {group.blacklist?.includes(member._id) ? (
                    <button
                      onClick={() => handleUnblacklistUser(member._id)}
                      className="unblacklist-btn"
                    >
                      Undo Blacklist
                    </button>
                  ) : (
                    <button
                      onClick={() => handleBlacklistUser(member._id)}
                      className="blacklist-btn"
                    >
                      Blacklist
                    </button>
                  )}
                </li>
              ))
          ) : (
            <li>No members found.</li>
          )}
        </ul>
        <button onClick={() => setShowManagementModal(false)}>Close</button>
      </ReactModal>
    </div>
  );
}

export default ViewGroup;