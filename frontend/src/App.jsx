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
import { setOnlineUsers, setSocket } from "./redux/userSlice.js";

function App() {
  const loading = getCurrentUser();
  getOtherUsers();
  const { userData } = useSelector((state) => state.user);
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

  if (loading) {
    return (
      <div className="w-full h-[100vh] flex flex-col items-center justify-center bg-slate-200 text-gray-700 text-[20px] gap-[10px]">
        <span>Loading...</span>
        <span className="text-[14px]">(Server start hone mein 30-50 sec lag sakte hain)</span>
      </div>
    );
  }

  return (
    <Routes>
      <Route path="/login" element={!userData ? <Login /> : <Navigate to="/" />} />
      <Route path="/signup" element={!userData ? <SignUp /> : <Navigate to="/profile" />} />
      <Route path="/" element={userData ? <Home /> : <Navigate to="/login" />} />
      <Route path="/profile" element={userData ? <Profile /> : <Navigate to="/signup" />} />
    </Routes>
  );
}

export default App;
