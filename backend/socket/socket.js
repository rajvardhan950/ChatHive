import http from "http";
import express from "express";
import jwt from "jsonwebtoken";
import { Server } from "socket.io";
import { allowedOrigins } from "../config/cors.js";

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: allowedOrigins },
});

// userId -> Set of socketIds (multiple tabs/devices)
const userSocketMap = {};

export const getReceiverSocketIds = (userId) =>
  userSocketMap[userId] ? [...userSocketMap[userId]] : [];

io.use((socket, next) => {
  try {
    const token = socket.handshake.auth?.token;
    if (!token) return next(new Error("no token"));
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    socket.userId = String(decoded.userId);
    next();
  } catch (err) {
    next(new Error("invalid token"));
  }
});

io.on("connection", (socket) => {
  const userId = socket.userId;
  if (!userSocketMap[userId]) userSocketMap[userId] = new Set();
  userSocketMap[userId].add(socket.id);
  io.emit("getOnlineUsers", Object.keys(userSocketMap));

  socket.on("disconnect", () => {
    userSocketMap[userId]?.delete(socket.id);
    if (userSocketMap[userId] && userSocketMap[userId].size === 0) {
      delete userSocketMap[userId];
    }
    io.emit("getOnlineUsers", Object.keys(userSocketMap));
  });
});

export { app, server, io };
