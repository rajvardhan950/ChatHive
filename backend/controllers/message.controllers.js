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

    const newMessage = await Message.create({ sender, receiver, message, image });

    let conversation = await Conversation.findOneAndUpdate(
      { participants: { $all: [sender, receiver] } },
      { $push: { messages: newMessage._id } },
      { new: true }
    );
    if (!conversation) {
      await Conversation.create({
        participants: [sender, receiver],
        messages: [newMessage._id],
      });
    }

    const socketIds = getReceiverSocketIds(receiver);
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
    const {receiver} = req.params;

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
