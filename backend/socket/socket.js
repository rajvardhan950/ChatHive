import http from "http";
import express from "express";
import jwt from "jsonwebtoken";
import { Server } from "socket.io";
import { allowedOrigins } from "../config/cors.js";
import Message from "../models/message.model.js";
import Conversation from "../models/conversation.model.js";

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
export const emitToUser = (userId, event, payload) => {
  if (typeof userId !== "string") return;
  const ids = getReceiverSocketIds(userId);
  if (ids.length > 0) io.to(ids).emit(event, payload);
};

// ---------- Voice / Video call signaling ----------
// userId -> peerId (jab tak call ring ho raha hai ya chal raha hai)
const callPeer = {};

// caller -> { caller, callee, type, answeredAt }  (call history banane ke liye)
const callMeta = {};

// call history ki entry chat mein save karo aur dono users ko realtime bhejo
const logCall = async ({ caller, callee, kind, outcome, duration }) => {
  try {
    const msg = await Message.create({
      sender: caller,
      receiver: callee,
      type: "call",
      status: "seen",
      call: { kind, outcome, duration },
    });
    const conv = await Conversation.findOneAndUpdate(
      { participants: { $all: [caller, callee] } },
      { $push: { messages: msg._id } },
      { returnDocument: "after" }
    );
    if (!conv) {
      await Conversation.create({ participants: [caller, callee], messages: [msg._id] });
    }
    emitToUser(caller, "callLog", msg);
    emitToUser(callee, "callLog", msg);
  } catch (error) {
    console.log("logCall error:", error.message);
  }
};

// call khatam hui: result decide karke history mein likho
// unansweredOutcome = jab kisi ne call uthayi hi nahi ("missed" ya "declined")
const finishCall = (a, b, unansweredOutcome) => {
  const meta =
    callMeta[a]?.callee === b ? callMeta[a] : callMeta[b]?.callee === a ? callMeta[b] : null;
  if (!meta) return;
  delete callMeta[meta.caller];
  const answered = !!meta.answeredAt;
  logCall({
    caller: meta.caller,
    callee: meta.callee,
    kind: meta.type,
    outcome: answered ? "ended" : unansweredOutcome,
    duration: answered ? Math.round((Date.now() - meta.answeredAt) / 1000) : 0,
  });
};

const clearCall = (userId) => {
  const peer = callPeer[userId];
  delete callPeer[userId];
  if (peer && callPeer[peer] === userId) delete callPeer[peer];
  return peer;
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

  // ---- call signaling (WebRTC offer/answer/ice sirf relay hote hain) ----
  socket.on("call:invite", (data) => {
    const to = data?.to;
    if (
      typeof to !== "string" ||
      to === userId ||
      !data?.offer ||
      !["audio", "video"].includes(data?.type)
    ) {
      return;
    }
    if (getReceiverSocketIds(to).length === 0) {
      logCall({ caller: userId, callee: to, kind: data.type, outcome: "missed", duration: 0 });
      return socket.emit("call:unavailable", { to, reason: "offline" });
    }
    if (callPeer[userId] || callPeer[to]) {
      logCall({ caller: userId, callee: to, kind: data.type, outcome: "missed", duration: 0 });
      return socket.emit("call:busy", { to });
    }
    callPeer[userId] = to;
    callPeer[to] = userId;
    callMeta[userId] = { caller: userId, callee: to, type: data.type, answeredAt: null };
    emitToUser(to, "call:incoming", { from: userId, type: data.type, offer: data.offer });
  });

  socket.on("call:accept", (data) => {
    const to = data?.to;
    if (typeof to !== "string" || !data?.answer) return;
    if (callPeer[userId] !== to || callPeer[to] !== userId) return;
    const meta = callMeta[to];
    if (meta && meta.callee === userId && !meta.answeredAt) meta.answeredAt = Date.now();
    emitToUser(to, "call:accepted", { from: userId, answer: data.answer });
    // is user ke baaki tabs ki ringing band karo
    const others = getReceiverSocketIds(userId).filter((id) => id !== socket.id);
    if (others.length > 0) io.to(others).emit("call:handled");
  });

  socket.on("call:reject", (data) => {
    const to = data?.to;
    if (typeof to !== "string" || callPeer[userId] !== to) return;
    clearCall(userId);
    finishCall(userId, to, "declined");
    emitToUser(to, "call:rejected", { from: userId, reason: data?.reason === "busy" ? "busy" : "declined" });
    const others = getReceiverSocketIds(userId).filter((id) => id !== socket.id);
    if (others.length > 0) io.to(others).emit("call:handled");
  });

  socket.on("call:end", (data) => {
    const to = data?.to;
    if (typeof to !== "string" || callPeer[userId] !== to) return;
    clearCall(userId);
    finishCall(userId, to, "missed");
    emitToUser(to, "call:ended", { from: userId });
  });

  socket.on("call:ice", (data) => {
    const to = data?.to;
    if (typeof to !== "string" || !data?.candidate) return;
    if (callPeer[userId] !== to) return; // sirf apne call-partner ko
    emitToUser(to, "call:ice", { from: userId, candidate: data.candidate });
  });

  socket.on("disconnect", () => {
    userSocketMap[userId]?.delete(socket.id);
    if (userSocketMap[userId] && userSocketMap[userId].size === 0) {
      delete userSocketMap[userId];
      // aakhri tab band hua: chalta hua call khatam karo aur samne wale ko batao
      if (callPeer[userId]) {
        const peer = clearCall(userId);
        finishCall(userId, peer, "missed");
        emitToUser(peer, "call:ended", { from: userId });
      }
    }
    io.emit("getOnlineUsers", Object.keys(userSocketMap));
  });
});

export { app, server, io };
