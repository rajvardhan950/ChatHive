import http from "http";
import express from "express";
import jwt from "jsonwebtoken";
import { Server } from "socket.io";
import { allowedOrigins } from "../config/cors.js";
import Message from "../models/message.model.js";

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: allowedOrigins },
});

// userId -> Set of socketIds (multiple tabs/devices)
const userSocketMap = {};

export const getReceiverSocketIds = (userId) =>
  userSocketMap[userId] ? [...userSocketMap[userId]] : [];

// kisi bhi user ke saare sockets ko event bhejna
const emitToUser = (userId, event, payload) => {
  if (typeof userId !== "string") return;
  const ids = getReceiverSocketIds(userId);
  if (ids.length > 0) io.to(ids).emit(event, payload);
};

// user online aaya: jo messages "sent" the unhe "delivered" mark karo
const markPendingAsDelivered = async (userId) => {
  try {
    const filter = { receiver: userId, status: "sent" };
    const senders = await Message.distinct("sender", filter);
    if (senders.length === 0) return;
    await Message.updateMany(filter, { status: "delivered" });
    senders.forEach((senderId) =>
      emitToUser(String(senderId), "messagesDelivered", { to: userId })
    );
  } catch (error) {
    console.log("markPendingAsDelivered error:", error.message);
  }
};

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
  markPendingAsDelivered(userId);

  // typing indicator
  socket.on("typing", (data) => emitToUser(data?.to, "typing", { from: userId }));
  socket.on("stopTyping", (data) => emitToUser(data?.to, "stopTyping", { from: userId }));

  socket.on("disconnect", () => {
    userSocketMap[userId]?.delete(socket.id);
    if (userSocketMap[userId] && userSocketMap[userId].size === 0) {
      delete userSocketMap[userId];
    }
    io.emit("getOnlineUsers", Object.keys(userSocketMap));
  });
});

export { app, server, io };
