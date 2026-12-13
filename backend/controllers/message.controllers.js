import mongoose from "mongoose";
import uploadOnCloudinary from "../config/cloudinary.js";
import Conversation from "../models/conversation.model.js";
import Message from "../models/message.model.js";
import { io, getReceiverSocketIds } from "../socket/socket.js";

export const sendMessage = async (req, res) => {
  try {
    const sender = req.userId;
    const { receiver } = req.params;
    const message = (req.body.message || "").trim();

    if (!mongoose.isValidObjectId(receiver)) {
      return res.status(400).json({ message: "Invalid receiver" });
    }
    if (!message && !req.file) {
      return res.status(400).json({ message: "Message is empty" });
    }

    let image = "";
    if (req.file) {
      image = await uploadOnCloudinary(req.file.path);
      if (!image) return res.status(500).json({ message: "Image upload failed" });
    }

    // receiver online hai to seedha "delivered", warna "sent"
    const socketIds = getReceiverSocketIds(receiver);
    const status = socketIds.length > 0 ? "delivered" : "sent";

    const newMessage = await Message.create({ sender, receiver, message, image, status });

    let conversation = await Conversation.findOneAndUpdate(
      { participants: { $all: [sender, receiver] } },
      { $push: { messages: newMessage._id } },
      { returnDocument: "after" }
    );
    if (!conversation) {
      await Conversation.create({
        participants: [sender, receiver],
        messages: [newMessage._id],
      });
    }

    if (socketIds.length > 0) {
      io.to(socketIds).emit("newMessage", newMessage);
    }

    return res.status(201).json(newMessage);
  } catch (error) {
    return res.status(500).json({ message: `Send Message Error: ${error.message}` });
  }
};

export const getMessages = async (req, res) => {
  try {
    const sender = req.userId;
    const { receiver } = req.params;

    const conversation = await Conversation.findOne({
      participants: { $all: [sender, receiver] },
    }).populate("messages");

    if (!conversation) {
      return res.status(200).json([]);
    }

    return res.status(200).json(conversation?.messages);
  } catch (error) {
    return res.status(500).json({
      message: `Get Messages Error: ${error.message}`,
    });
  }
};

// receiver ne chat khol li: sender ke saare messages "seen" ho jaate hain
export const markSeen = async (req, res) => {
  try {
    const me = req.userId;
    const { sender } = req.params;

    if (!mongoose.isValidObjectId(sender)) {
      return res.status(400).json({ message: "Invalid sender" });
    }

    const result = await Message.updateMany(
      { sender, receiver: me, status: { $ne: "seen" } },
      { status: "seen" }
    );

    if (result.modifiedCount > 0) {
      const ids = getReceiverSocketIds(sender);
      if (ids.length > 0) io.to(ids).emit("messagesSeen", { by: me });
    }

    return res.status(200).json({ updated: result.modifiedCount });
  } catch (error) {
    return res.status(500).json({ message: `Mark Seen Error: ${error.message}` });
  }
};

// "delete for everyone": sirf sender apna message delete kar sakta hai
export const deleteMessage = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ message: "Invalid message id" });
    }

    const msg = await Message.findById(id);
    if (!msg) return res.status(404).json({ message: "Message not found" });
    if (msg.type === "call") {
      return res.status(400).json({ message: "Call history delete nahi ho sakti" });
    }
    if (String(msg.sender) !== String(req.userId)) {
      return res.status(403).json({ message: "You can delete only your own messages" });
    }

    if (!msg.deleted) {
      msg.deleted = true;
      msg.message = "";
      msg.image = "";
      await msg.save();
    }

    const ids = getReceiverSocketIds(String(msg.receiver));
    if (ids.length > 0) {
      io.to(ids).emit("messageDeleted", {
        _id: msg._id,
        deleted: true,
        message: "",
        image: "",
      });
    }

    return res.status(200).json(msg);
  } catch (error) {
    return res.status(500).json({ message: `Delete Message Error: ${error.message}` });
  }
};
