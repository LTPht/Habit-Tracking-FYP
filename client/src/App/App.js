import './App.css';
import React, { useEffect, useState } from "react";
import {
  BrowserRouter as Router,
  Routes,
  Route,
  Navigate
} from "react-router-dom";
import RequireAuth from "../RequireAuth";
import Register from "../features/Account/Register";
import Login from "../features/Account/Login";
import Layout from "../components/Layout/Layout";
import Dashboard from "../features/Dashboard/Dashboard";
import Profile from "../features/Profile/Profile";
import FindUsers from '../features/Search/FindUsers';
import FollowingActivity from '../features/Follow/FollowingActivity';
import Following from '../features/Follow/Following';
import Followers from '../features/Follow/Followers';
import PublicProfile from '../features/Profile/PublicProfile';
import ChatPage from '../components/Chat/ChatPage';
import { io } from "socket.io-client";
import YourGroup from "../features/Group/YourGroup";
import Group from "../features/Group/Group";
import InGroup from "../features/Group/InGroup";
import ViewGroup from "../features/Group/ViewGroup";

const socket = io("http://localhost:5000", { withCredentials: true });

function App() {
  const [user, setUser] = useState(null);
  const [friends, setFriends] = useState([]);
  const backendURL = "http://localhost:5000";
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch(`${backendURL}/auth/current-user`, {
      method: "GET",
      credentials: "include",
    })
      .then((res) => {
        if (!res.ok) throw new Error("Not authenticated");
        return res.json();
      })
      .then((data) => {
        setUser(data.user || null);
        setFriends(data.user?.friends || []);
      })
      .catch(() => setUser(null))
      .finally(() => setLoading(false));
  }, [backendURL]);

  useEffect(() => {
    if (!user || !user._id) return;
    socket.emit("register", user._id);
  }, [user]);

  if (loading) return <p>Loading...</p>;

  return (
    <Router>
      <Routes>
        <Route
          path="/"
          element={user
            ? <Navigate to="/dashboard" replace />
            : <Login backendURL={backendURL} setUser={setUser} />}
        />
        <Route
          path="/register"
          element={<Register backendURL={backendURL} />}
        />
        <Route
          path="/dashboard"
          element={
            <RequireAuth user={user}>
              <Layout user={user} backendURL={backendURL}>
                <Dashboard user={user} backendURL={backendURL} />
              </Layout>
            </RequireAuth>
          }
        />
        <Route
          path="/users/profile"
          element={
            <RequireAuth user={user}>
              <Layout user={user} backendURL={backendURL}>
                <Profile backendURL={backendURL} />
              </Layout>
            </RequireAuth>
          }
        />
        <Route
          path="/chat/:roomId"
          element={
            <RequireAuth user={user}>
              <Layout user={user} backendURL={backendURL}>
                <ChatPage backendURL={backendURL} currentUser={user} socket={socket} />
              </Layout>
            </RequireAuth>
          }
        />
        <Route
          path="/chats"
          element={
            <RequireAuth user={user}>
              <Layout user={user} backendURL={backendURL}>
                <ChatPage backendURL={backendURL} currentUser={user} socket={socket} />
              </Layout>
            </RequireAuth>
          }
        />
        <Route
          path="/find-users"
          element={
            <RequireAuth user={user}>
              <Layout user={user} backendURL={backendURL}>
                <FindUsers backendURL={backendURL} />
              </Layout>
            </RequireAuth>
          }
        />
        <Route
          path="/following-activity"
          element={
            <RequireAuth user={user}>
              <Layout user={user} backendURL={backendURL}>
                <FollowingActivity backendURL={backendURL} />
              </Layout>
            </RequireAuth>
          }
        />
        <Route
          path="/following"
          element={
            <RequireAuth user={user}>
              <Layout user={user} backendURL={backendURL}>
                <Following backendURL={backendURL} />
              </Layout>
            </RequireAuth>
          }
        />
        <Route
          path="/followers"
          element={
            <RequireAuth user={user}>
              <Layout user={user} backendURL={backendURL}>
                <Followers backendURL={backendURL} />
              </Layout>
            </RequireAuth>
          }
        />
        <Route
          path="/users/profile/:id"
          element={<PublicProfile backendURL={backendURL} user={user} friends={friends} />}
        />
        <Route
          path="/users/:id"
          element={<PublicProfile backendURL={backendURL} user={user} friends={friends} />}
        />
        <Route path="/groups/your"
          element={
            <RequireAuth user={user}>
              <Layout user={user} backendURL={backendURL}>
                <YourGroup currentUser={user} backendURL={backendURL} />
              </Layout>
            </RequireAuth>
          }
        />
        <Route path="/groups/explore"
          element={
            <RequireAuth user={user}>
              <Layout user={user} backendURL={backendURL}>
                <Group currentUser={user} backendURL={backendURL} />
              </Layout>
            </RequireAuth>
          }
        />
        <Route path="/groups/joined"
          element={
            <RequireAuth user={user}>
              <Layout user={user} backendURL={backendURL}>
                <InGroup currentUser={user} backendURL={backendURL} />
              </Layout>
            </RequireAuth>
          }
        />
        <Route path="/group/view/:groupId"
          element={
            <RequireAuth user={user}>
              <Layout user={user} backendURL={backendURL} socket={socket}>
                <ViewGroup currentUser={user} backendURL={backendURL} user={user} />
              </Layout>
            </RequireAuth>
          }
        />
      </Routes>
    </Router>
  );
}

export default App;