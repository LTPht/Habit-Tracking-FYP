import React, { useState } from "react";
import { NavLink } from "react-router-dom";
import "./Sidebar.css";

function Sidebar({ isCollapsed, setIsCollapsed }) {
  const [groupsOpen, setGroupsOpen] = useState(false);
  const [collapseWidth, setCollapseWidth] = useState(false);
  const [collapseHeight, setCollapseHeight] = useState(false);

  const handleCollapse = () => {
    setCollapseHeight(true); // collapse height first
    setTimeout(() => setCollapseWidth(true), 300); // then collapse width
  };

  const handleExpand = () => {
    setCollapseWidth(false); // expand width first
    setTimeout(() => setCollapseHeight(false), 300); // then expand height
  };

  const handleToggle = () => {
    if (!collapseHeight && !collapseWidth) {
      handleCollapse();
    } else {
      handleExpand();
    }
  };

  return (
    <div className={`sidebar 
       ${collapseHeight ? "height-collapsed" : ""} 
       ${collapseWidth ? "width-collapsed" : "expanded"}`}>
      <button className="toggle-btn" onClick={handleToggle}>
        <span className="bar"></span>
        <span className="bar"></span>
        <span className="bar"></span>
      </button>
      <div>
        <nav>
          <NavLink to="/dashboard" style={{ paddingLeft: "1rem" }}>{!isCollapsed && "Dashboard"}</NavLink>
          <NavLink to="/chats" style={{ paddingLeft: "1rem" }}>{!isCollapsed && "Chats"}</NavLink>
          <NavLink to="/find-users" style={{ paddingLeft: "1rem" }}>{!isCollapsed && "Find People"}</NavLink>
          <NavLink to="/following-activity" style={{ paddingLeft: "1rem" }}>{!isCollapsed && "Following Activity"}</NavLink>
          <NavLink to="/following" style={{ paddingLeft: "1rem" }}>{!isCollapsed && "Following"}</NavLink>
          <NavLink to="/followers" style={{ paddingLeft: "1rem" }}>{!isCollapsed && "Followers"}</NavLink>
          <div className="sidebar-section" style={{ paddingLeft: "1rem" }}>
            <div
              onClick={() => setGroupsOpen(open => !open)}
              style={{ cursor: "pointer", fontWeight: "500" }}
            >
              <span role="img" aria-label="groups"></span> {!isCollapsed && "Groups"} {groupsOpen && "▾"}
            </div>
            <ul className={`sidebar-dropdown-list ${groupsOpen ? "open" : ""}`}>
              <li>
                <NavLink to="/groups/your" className={({ isActive }) => (isActive ? "active" : "")}>
                  {!isCollapsed && "Your Groups"}
                </NavLink>
              </li>
              <li>
                <NavLink to="/groups/explore" className={({ isActive }) => (isActive ? "active" : "")}>
                  {!isCollapsed && "Explore Groups"}
                </NavLink>
              </li>
              <li>
                <NavLink to="/groups/joined" className={({ isActive }) => (isActive ? "active" : "")}>
                  {!isCollapsed && "Groups Joined"}
                </NavLink>
              </li>
            </ul>
          </div>
        </nav>
      </div>
    </div>
  );
}

export default Sidebar;