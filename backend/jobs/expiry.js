import Message from "../models/message.model.js";
import Conversation from "../models/conversation.model.js";
import { emitToUser } from "../socket/socket.js";

let running = false;

// expire ho chuke (disappearing) messages database se hata do aur dono users ko batao
export const sweepExpired = async () => {
  if (running) return;
  running = true;
  try {
    const expired = await Message.find({ expiresAt: { $lte: new Date() } }).select("_id sender receiver");
    if (expired.length === 0) return;

    for (const m of expired) {
      await Conversation.updateOne(
        { participants: { $all: [m.sender, m.receiver] } },
        { $pull: { messages: m._id } }
      );
    }
    await Message.deleteMany({ _id: { $in: expired.map((m) => m._id) } });

    for (const m of expired) {
      emitToUser(String(m.sender), "messageExpired", { _id: m._id });
      emitToUser(String(m.receiver), "messageExpired", { _id: m._id });
    }
  } catch (error) {
    console.log("sweepExpired error:", error.message);
  } finally {
    running = false;
  }
};

export const startExpirySweeper = () => {
  setInterval(sweepExpired, 5000);
};
