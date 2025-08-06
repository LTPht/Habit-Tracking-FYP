import React, { useState } from "react";
import Sidebar from "../Sidebar/Sidebar";
import "./Layout.css";
import TopBar from "../Topbar/Topbar";

const Layout = ({ children, user, friends, backendURL }) => {
  const [isCollapsed, setIsCollapsed] = useState(false);
  return (
    <div className="layout-container">
      <Sidebar user={user} friends={friends} isCollapsed={isCollapsed} setIsCollapsed={setIsCollapsed} />
      <div className={`main-content-wrapper ${isCollapsed ? "sidebar-collapsed" : ""}`}>
        <TopBar backendURL={backendURL} user={user} />
        <main className="main-content">{children}</main>
      </div>
    </div>
  );
};

export default Layout;