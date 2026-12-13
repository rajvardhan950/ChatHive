import mongoose from "mongoose";

const messageSchema = new mongoose.Schema(
  {
    sender: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    receiver: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    message: {
      type: String,
      default: "",
    },
    image: {
      type: String,
      default: "",
    },
    // sent -> delivered (receiver online) -> seen (receiver ne chat khol ke dekha)
    status: {
      type: String,
      enum: ["sent", "delivered", "seen"],
      default: "sent",
    },
    // text message ya call history ki entry
    type: {
      type: String,
      enum: ["text", "call"],
      default: "text",
    },
    // sirf type="call" ke liye
    call: {
      kind: { type: String, enum: ["audio", "video"] },
      outcome: { type: String, enum: ["ended", "missed", "declined"] },
      duration: { type: Number }, // seconds
    },
    // disappearing message: is time ke baad message apne aap delete ho jaata hai
    expiresAt: {
      type: Date,
    },
    // "delete for everyone" ke liye soft delete
    deleted: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true }
);

const Message = mongoose.model("Message", messageSchema);

export default Message;
