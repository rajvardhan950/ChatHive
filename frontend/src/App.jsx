import React, { useEffect } from "react";
import { Routes, Route, Navigate } from "react-router-dom";
import Login from "./pages/Login.jsx";
import SignUp from "./pages/SignUp.jsx";
import Home from "./pages/Home.jsx";
import Profile from "./pages/Profile.jsx";
import getCurrentUser from "./customHooks/getCurrentUser.jsx";
import getOtherUsers from "./customHooks/getOtherUsers.jsx";
import { useDispatch, useSelector } from "react-redux";
import { io } from "socket.io-client";
import { serverUrl } from "./main.jsx";
import { setOnlineUsers, setSocket, incrementUnread } from "./redux/userSlice.js";
import { CallProvider } from "./components/CallProvider.jsx";

function App() {
  const loading = getCurrentUser();
  getOtherUsers();
  const { userData, socket, selectedUser, otherUsers, unreadCounts } = useSelector((state) => state.user);
  const dispatch = useDispatch();

  useEffect(() => {
    if (!userData?._id) return;

    const socketio = io(serverUrl, {
      auth: { token: localStorage.getItem("token") },
    });
    dispatch(setSocket(socketio));
    socketio.on("getOnlineUsers", (users) => dispatch(setOnlineUsers(users)));

    return () => {
      socketio.close();
      dispatch(setSocket(null));
    };
  }, [userData?._id]);

  // 1) Notification permission: pehle click pe maangte hain
  useEffect(() => {
    if (!userData?._id || typeof Notification === "undefined") return;
    if (Notification.permission !== "default") return;
    const ask = () => Notification.requestPermission();
    window.addEventListener("click", ask, { once: true });
    return () => window.removeEventListener("click", ask);
  }, [userData?._id]);

  // 2) Naya message aane par unread count + browser notification
  useEffect(() => {
    if (!socket) return;
    const handleNewMessage = (mess) => {
      const chatOpen = selectedUser?._id === mess.sender;
      const tabActive = document.visibilityState === "visible" && document.hasFocus();
      if (chatOpen && tabActive) return;
      if (!chatOpen) dispatch(incrementUnread(mess.sender));

      if (typeof Notification !== "undefined" && Notification.permission === "granted") {
        try {
          const sender = otherUsers?.find((u) => u._id === mess.sender);
          const n = new Notification(sender?.name || sender?.userName || "New message", {
            body: mess.message || "Photo bheji",
            icon: sender?.image || undefined,
            tag: mess.sender,
          });
          n.onclick = () => {
            window.focus();
            n.close();
          };
        } catch (e) {
          console.log(e);
        }
      }
    };
    // missed call: chat khuli na ho to unread badge
    const handleCallLog = (msg) => {
      if (msg.call?.outcome === "missed" && msg.receiver === userData?._id && selectedUser?._id !== msg.sender) {
        dispatch(incrementUnread(msg.sender));
      }
    };
    socket.on("newMessage", handleNewMessage);
    socket.on("callLog", handleCallLog);
    return () => {
      socket.off("newMessage", handleNewMessage);
      socket.off("callLog", handleCallLog);
    };
  }, [socket, selectedUser?._id, otherUsers, userData?._id]);

  // 3) Tab title mein unread count
  const totalUnread = Object.values(unreadCounts || {}).reduce((a, b) => a + b, 0);
  useEffect(() => {
    document.title = totalUnread > 0 ? `(${totalUnread}) ChatHive` : "ChatHive";
  }, [totalUnread]);

  if (loading) {
    return (
      <div className="w-full h-[100vh] flex flex-col items-center justify-center bg-slate-200 text-gray-700 text-[20px] gap-[10px]">
        <span>Loading...</span>
        <span className="text-[14px]">(Server start hone mein 30-50 sec lag sakte hain)</span>
      </div>
    );
  }

  return (
    <CallProvider>
    <Routes>
      <Route path="/login" element={!userData ? <Login /> : <Navigate to="/" />} />
      <Route path="/signup" element={!userData ? <SignUp /> : <Navigate to="/profile" />} />
      <Route path="/" element={userData ? <Home /> : <Navigate to="/login" />} />
      <Route path="/profile" element={userData ? <Profile /> : <Navigate to="/signup" />} />
    </Routes>
    </CallProvider>
  );
}

export default App;
