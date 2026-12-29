const express = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const User = require("../models/User");
const { protect, adminOnly } = require("../middleware/authMiddleware");

const router = express.Router();

const signToken = (user) =>
  jwt.sign(
    { id: user._id, role: user.role, name: user.name, phone: user.phone },
    process.env.JWT_SECRET,
    { expiresIn: "7d" }
  );

router.post("/signup", async (req, res, next) => {
  try {
    const { name, phone, email, password } = req.body;
    if (!name || !phone || !password) {
      res.status(400);
      throw new Error("Name, phone, and password are required");
    }
    const existing = await User.findOne({ phone: String(phone).trim() });
    if (existing) {
      res.status(400);
      throw new Error("Phone number already registered");
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const user = await User.create({
      name: String(name).trim(),
      phone: String(phone).trim(),
      email: email ? String(email).trim().toLowerCase() : undefined,
      password: hashedPassword,
      role: "customer",
    });

    res.status(201).json({
      token: signToken(user),
      user: { id: user._id, name: user.name, phone: user.phone, role: user.role },
    });
  } catch (err) {
    next(err);
  }
});

router.post("/login", async (req, res, next) => {
  try {
    const { phone, password } = req.body;
    const user = await User.findOne({ phone: String(phone || "").trim() });
    if (!user || !(await bcrypt.compare(password || "", user.password))) {
      res.status(400);
      throw new Error("Invalid mobile number or password");
    }

    res.json({
      token: signToken(user),
      user: { id: user._id, name: user.name, phone: user.phone, role: user.role },
    });
  } catch (err) {
    next(err);
  }
});

// Public: Footer reads social links
router.get("/social", async (_req, res, next) => {
  try {
    const admin = await User.findOne({ role: "admin" }).select("socialLinks");
    return res.json(admin?.socialLinks || {});
  } catch (err) {
    return next(err);
  }
});

// Admin only: Update social links
router.put("/social", protect, adminOnly, async (req, res, next) => {
  try {
    const { insta, fb, yt, wa } = req.body;
    const socialLinks = {
      insta: String(insta || "").trim(),
      fb: String(fb || "").trim(),
      yt: String(yt || "").trim(),
      wa: String(wa || "").trim(),
    };

    const userId = req.user?._id || req.user?.id;
    const updated = await User.findByIdAndUpdate(
      userId,
      { $set: { socialLinks } },
      { new: true, runValidators: true }
    ).select("socialLinks");

    return res.json(updated?.socialLinks || socialLinks);
  } catch (err) {
    return next(err);
  }
});

module.exports = router;