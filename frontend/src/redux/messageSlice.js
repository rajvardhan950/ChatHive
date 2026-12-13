import { createSlice } from "@reduxjs/toolkit";

const messageSlice = createSlice({
  name: "message",
  initialState: {
    messages: [],
  },
  reducers: {
    setMessages: (state, action) => {
      state.messages = action.payload;
    },
    addMessage: (state, action) => {
      // same message dobara na judey (realtime + fetch ek saath aaye to)
      if (state.messages.some((m) => m._id === action.payload._id)) return;
      state.messages.push(action.payload);
    },
    // ek message ko update karo (jaise delete hone par)
    updateMessage: (state, action) => {
      const i = state.messages.findIndex((m) => m._id === action.payload._id);
      if (i !== -1) state.messages[i] = { ...state.messages[i], ...action.payload };
    },
    // receiver ke saare messages ka status badlo (delivered / seen)
    markMessagesStatus: (state, action) => {
      const { receiver, status } = action.payload;
      state.messages.forEach((m) => {
        if (m.receiver !== receiver || m.deleted) return;
        if (status === "delivered" && m.status === "sent") m.status = "delivered";
        if (status === "seen" && m.status !== "seen") m.status = "seen";
      });
    },
  },
});

export const { setMessages, addMessage, updateMessage, markMessagesStatus } = messageSlice.actions;
export default messageSlice.reducer;
