import "dotenv/config";
import express from "express";
import cors from "cors";
import helmet from "helmet";
import { rateLimit } from "express-rate-limit";
import connectDB from "./config/db.js";
import { allowedOrigins } from "./config/cors.js";
import authRouter from "./routes/auth.routes.js";
import userRouter from "./routes/user.routes.js";
import messageRouter from "./routes/message.routes.js";
import { app, server } from "./socket/socket.js";
import { startExpirySweeper } from "./jobs/expiry.js";

const port = process.env.PORT || 5000;

// Render proxy ke peeche hai, isliye asli client IP ke liye zaroori
app.set("trust proxy", 1);

app.use(helmet({ crossOriginResourcePolicy: { policy: "cross-origin" } }));
app.use(cors({ origin: allowedOrigins }));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Rate limiting: brute-force login aur spam se bachne ke liye
const apiLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 300,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: { message: "Too many requests, please slow down" },
});
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 30,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: { message: "Too many login attempts, try again after 15 minutes" },
});

app.get("/", (req, res) => res.send("ChatHive API running"));
app.use("/api", apiLimiter);
app.use("/api/auth", authLimiter, authRouter);
app.use("/api/user", userRouter);
app.use("/api/message", messageRouter);

server.listen(port, async () => {
  await connectDB();
  startExpirySweeper();
  console.log(`server started on ${port}`);
});
