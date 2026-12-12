import "dotenv/config";
import express from "express";
import cors from "cors";
import connectDB from "./config/db.js";
import { allowedOrigins } from "./config/cors.js";
import authRouter from "./routes/auth.routes.js";
import userRouter from "./routes/user.routes.js";
import messageRouter from "./routes/message.routes.js";
import { app, server } from "./socket/socket.js";

const port = process.env.PORT || 5000;

app.use(cors({ origin: allowedOrigins }));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.get("/", (req, res) => res.send("ChatHive API running"));
app.use("/api/auth", authRouter);
app.use("/api/user", userRouter);
app.use("/api/message", messageRouter);

server.listen(port, async () => {
  await connectDB();
  console.log(`server started on ${port}`);
});
