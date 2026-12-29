const express = require("express");
const Coupon = require("../models/Coupon");
const { protect, adminOnly } = require("../middleware/authMiddleware");

const router = express.Router();

router.post("/", protect, adminOnly, async (req, res, next) => {
  try {
    const coupon = await Coupon.create(req.body);
    res.status(201).json(coupon);
  } catch (err) {
    next(err);
  }
});

router.get("/active", async (req, res, next) => {
  try {
    const coupons = await Coupon.find({
      isActive: true,
      expiryDate: { $gte: new Date() },
    });
    res.json(coupons);
  } catch (err) {
    next(err);
  }
});

router.post("/apply", async (req, res, next) => {
  try {
    const { code, subtotal } = req.body;
    const coupon = await Coupon.findOne({
      code: String(code || "").trim().toUpperCase(),
      isActive: true,
    });
    if (!coupon) {
      res.status(404);
      throw new Error("Invalid coupon code");
    }
    if (new Date(coupon.expiryDate) < new Date()) {
      res.status(400);
      throw new Error("Coupon expired");
    }
    const sub = Number(subtotal) || 0;
    if (sub < coupon.minOrderAmount) {
      res.status(400);
      throw new Error(`Minimum order ₹${coupon.minOrderAmount} required`);
    }

    const rawDiscount =
      coupon.discountType === "PERCENT"
        ? Math.round((sub * coupon.discountValue) / 100)
        : coupon.discountValue;
    const discount = Math.min(rawDiscount, coupon.maxDiscount, sub);

    res.json({ valid: true, code: coupon.code, discount });
  } catch (err) {
    next(err);
  }
});

module.exports = router;