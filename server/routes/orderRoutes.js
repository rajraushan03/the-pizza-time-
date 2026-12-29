const express = require("express");
const mongoose = require("mongoose");
const Razorpay = require("razorpay");
const crypto = require("crypto");
const Order = require("../models/Order");
const { protect, adminOnly } = require("../middleware/authMiddleware");
const { calculateOrderTotals } = require("../utils/calculateTotal");

const router = express.Router();

const ALLOWED_STATUSES = [
  "Confirmed",
  "Preparing",
  "Out for Delivery",
  "Delivered",
  "Cancelled",
];

const getRazorpayClient = () => {
  if (!process.env.RAZORPAY_KEY_ID || !process.env.RAZORPAY_KEY_SECRET) {
    throw new Error("Razorpay keys are not configured on the server");
  }
  return new Razorpay({
    key_id: process.env.RAZORPAY_KEY_ID,
    key_secret: process.env.RAZORPAY_KEY_SECRET,
  });
};

const normalizePincode = (source = {}) => {
  const raw = source?.pincode ?? source?.location?.pincode ?? "";
  const digits = String(raw).replace(/\D/g, "").slice(0, 6);
  return digits || undefined;
};

const sendRouteError = (res, next, err) => {
  const msg = String(err?.message || "");
  if (
    msg.includes("Order items are required") ||
    msg.includes("Menu item not found") ||
    msg.includes("out of stock") ||
    msg.includes("Invalid size") ||
    msg.includes("Invalid coupon") ||
    msg.includes("Coupon expired") ||
    msg.includes("Minimum order")
  ) {
    return res.status(400).json({ message: msg });
  }
  return next(err);
};

router.post("/create-razorpay", protect, async (req, res, next) => {
  try {
    const { items, orderMode = "Delivery", couponCode } = req.body;
    const pincode = normalizePincode(req.body);

    const totals = await calculateOrderTotals({
      items,
      orderMode,
      couponCode,
      pincode,
    });
    const razorpay = getRazorpayClient();

    const rpOrder = await razorpay.orders.create({
      amount: Math.round(totals.totalAmount * 100),
      currency: "INR",
      receipt: `tpt_${Date.now()}`,
    });

    res.json({ ...rpOrder, calculatedTotals: totals });
  } catch (err) {
    sendRouteError(res, next, err);
  }
});

router.post("/verify-and-save", protect, async (req, res, next) => {
  try {
    const {
      orderData,
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature,
    } = req.body;

    if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
      return res.status(400).json({ message: "Payment details are incomplete" });
    }
    if (!process.env.RAZORPAY_KEY_SECRET) {
      return res.status(500).json({ message: "Razorpay secret is not configured" });
    }

    const expectedSign = crypto
      .createHmac("sha256", process.env.RAZORPAY_KEY_SECRET)
      .update(`${razorpay_order_id}|${razorpay_payment_id}`)
      .digest("hex");

    const expectedBuf = Buffer.from(expectedSign, "utf8");
    const actualBuf = Buffer.from(String(razorpay_signature), "utf8");
    if (
      expectedBuf.length !== actualBuf.length ||
      !crypto.timingSafeEqual(expectedBuf, actualBuf)
    ) {
      return res.status(400).json({ message: "Payment verification failed!" });
    }

    const orderMode = orderData?.orderMode === "Takeaway" ? "Takeaway" : "Delivery";
    const pincode = normalizePincode(orderData);

    const totals = await calculateOrderTotals({
      items: orderData?.items,
      orderMode,
      couponCode: orderData?.couponCode,
      pincode,
    });

    const location = {
      ...(orderData?.location || {}),
      ...(pincode ? { pincode } : {}),
    };

    const order = await Order.create({
      user: req.user.id,
      items: totals.verifiedItems,
      orderMode,
      location,
      couponCode: totals.couponCode,
      discountAmount: totals.discountAmount,
      subtotal: totals.subtotal,
      gst: totals.gst,
      deliveryFee: totals.deliveryFee,
      totalAmount: totals.totalAmount,
      paymentMethod: "RAZORPAY",
      paymentStatus: "PAID",
      razorpayOrderId: razorpay_order_id,
      razorpayPaymentId: razorpay_payment_id,
    });

    res.status(201).json(order);
  } catch (err) {
    sendRouteError(res, next, err);
  }
});

router.post("/cod", protect, async (req, res, next) => {
  try {
    const orderMode = req.body?.orderMode === "Takeaway" ? "Takeaway" : "Delivery";
    const pincode = normalizePincode(req.body);

    const totals = await calculateOrderTotals({
      items: req.body?.items,
      orderMode,
      couponCode: req.body?.couponCode,
      pincode,
    });

    const location = {
      ...(req.body?.location || {}),
      ...(pincode ? { pincode } : {}),
    };

    const order = await Order.create({
      user: req.user.id,
      items: totals.verifiedItems,
      orderMode,
      location,
      couponCode: totals.couponCode,
      discountAmount: totals.discountAmount,
      subtotal: totals.subtotal,
      gst: totals.gst,
      deliveryFee: totals.deliveryFee,
      totalAmount: totals.totalAmount,
      paymentMethod: "COD",
      paymentStatus: "PENDING",
    });

    res.status(201).json(order);
  } catch (err) {
    sendRouteError(res, next, err);
  }
});

router.get("/my-orders", protect, async (req, res, next) => {
  try {
    const orders = await Order.find({ user: req.user.id }).sort({ createdAt: -1 });
    res.json(orders);
  } catch (err) {
    next(err);
  }
});

router.get("/", protect, adminOnly, async (req, res, next) => {
  try {
    const orders = await Order.find()
      .populate("user", "name phone")
      .sort({ createdAt: -1 });
    res.json(orders);
  } catch (err) {
    next(err);
  }
});

router.patch("/:id/status", protect, adminOnly, async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: "Invalid order ID" });
    }
    if (!ALLOWED_STATUSES.includes(req.body?.orderStatus)) {
      return res.status(400).json({ message: "Invalid order status" });
    }

    const order = await Order.findByIdAndUpdate(
      req.params.id,
      { orderStatus: req.body.orderStatus },
      { new: true, runValidators: true }
    );
    if (!order) {
      return res.status(404).json({ message: "Order not found" });
    }
    res.json(order);
  } catch (err) {
    next(err);
  }
});

module.exports = router;