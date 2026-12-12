import User from "../models/user.model.js";
import bcrypt from "bcryptjs";
import genToken from "../config/token.js";

const safeUser = (user) => {
  const obj = user.toObject();
  delete obj.password;
  return obj;
};

export const signUp = async (req, res) => {
  try {
    const userName = req.body.userName?.trim();
    const email = req.body.email?.trim().toLowerCase();
    const { password } = req.body;

    if (!userName || !email || !password) {
      return res.status(400).json({ message: "All fields are required" });
    }
    if (password.length < 6) {
      return res.status(400).json({ message: "Password must be at least 6 characters long" });
    }
    if (await User.findOne({ userName })) {
      return res.status(400).json({ message: "UserName already exists" });
    }
    if (await User.findOne({ email })) {
      return res.status(400).json({ message: "Email already exists" });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const user = await User.create({ userName, email, password: hashedPassword });
    const token = await genToken(user._id);

    return res.status(201).json({ user: safeUser(user), token });
  } catch (error) {
    return res.status(500).json({ message: "signup error", error: error.message });
  }
};

export const login = async (req, res) => {
  try {
    const email = req.body.email?.trim().toLowerCase();
    const { password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ message: "Email and password are required" });
    }

    const user = await User.findOne({ email });
    if (!user) return res.status(400).json({ message: "User not found" });

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) return res.status(400).json({ message: "Incorrect password" });

    const token = await genToken(user._id);
    return res.status(200).json({ user: safeUser(user), token });
  } catch (error) {
    return res.status(500).json({ message: "login error", error: error.message });
  }
};

export const logout = async (req, res) => {
  return res.status(200).json({ message: "Logged out successfully" });
};
